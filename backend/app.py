"""Arabic ASR demo backend (FastAPI).

Loads up to three Whisper models once at startup and transcribes the same
audio with each of them, so the frontend can show them side by side.

Run (from the backend folder):
    uvicorn app:app --host 127.0.0.1 --port 8000

Models are configured in models.json (same folder). A model whose local
folder is missing is skipped with a warning, so the app still starts.

Deployment settings (environment variables; a local run needs none of them):
    ASR_MODELS=small,r6             load only these model keys (default: every model in models.json)
    MODEL_SOURCE_R6=user/repo       load a model from a Hugging Face repo instead of its models/ folder
                                    (MODEL_SOURCE_<KEY>; a private repo also needs HF_TOKEN)
    ALLOWED_ORIGINS=https://x.app   extra sites allowed to call the API, comma-separated
R8 is research use only: never list it in ASR_MODELS on a public deployment.
"""
from __future__ import annotations

import io
import json
import logging
import os
import time
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from transformers import WhisperForConditionalGeneration, WhisperProcessor

SR = 16_000
CHUNK_S = 30            # Whisper reads 30 s at a time; longer audio is split
MAX_AUDIO_S = 180       # refuse anything longer than 3 minutes
HERE = Path(__file__).resolve().parent

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("asr-demo")

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32

MODELS: dict[str, dict] = {}   # key -> {"info": {...}, "model": ..., "processor": ...}


def _load_models() -> None:
    cfg = json.loads((HERE / "models.json").read_text(encoding="utf-8"))
    wanted = [k.strip() for k in os.environ.get("ASR_MODELS", "").split(",") if k.strip()]
    for m in cfg["models"]:
        if wanted and m["key"] not in wanted:
            log.info("skipping %s: not listed in ASR_MODELS", m["key"])
            continue
        src = os.environ.get(f"MODEL_SOURCE_{m['key'].upper()}", m["source"])
        local = (HERE / src) if src.startswith("models/") else None   # otherwise a Hugging Face repo id
        if local is not None and not (local / "config.json").exists():
            # also covers a folder that only holds the PUT_..._HERE.txt placeholder
            log.warning("skipping %s: no model files (config.json) in %s", m["key"], local)
            continue
        path = str(local) if local is not None else src
        t0 = time.time()
        try:
            processor = WhisperProcessor.from_pretrained(path)
            model = WhisperForConditionalGeneration.from_pretrained(path, dtype=DTYPE).to(DEVICE).eval()
        except Exception as e:  # noqa: BLE001  e.g. no internet, or a private repo without HF_TOKEN
            log.warning("skipping %s: could not load %s (%s)", m["key"], path, e)
            continue
        MODELS[m["key"]] = {"info": {k: v for k, v in m.items() if k != "source"}, "model": model, "processor": processor}
        log.info("loaded %s from %s on %s in %.1fs", m["key"], path, DEVICE, time.time() - t0)
    if not MODELS:
        raise RuntimeError("no model could be loaded: check models.json and the models/ folder")


def _read_audio(data: bytes) -> np.ndarray:
    """Any format soundfile reads (wav, flac, ogg, mp3) -> mono float32 at 16 kHz."""
    try:
        audio, sr = sf.read(io.BytesIO(data), dtype="float32", always_2d=False)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"could not read the audio file ({e}); send WAV, FLAC, OGG or MP3") from e
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if sr != SR:
        import librosa
        audio = librosa.resample(audio, orig_sr=sr, target_sr=SR)
    if len(audio) < SR * 0.3:
        raise HTTPException(400, "audio is shorter than 0.3 s")
    if len(audio) > SR * MAX_AUDIO_S:
        raise HTTPException(400, f"audio is longer than {MAX_AUDIO_S} s")
    return audio.astype(np.float32)


@torch.inference_mode()
def _transcribe(key: str, audio: np.ndarray, guards: bool) -> str:
    entry = MODELS[key]
    processor, model = entry["processor"], entry["model"]
    chunks = [audio[i:i + SR * CHUNK_S] for i in range(0, len(audio), SR * CHUNK_S)]
    chunks = [c for c in chunks if len(c) >= SR * 0.3]
    feats = processor.feature_extractor(chunks, sampling_rate=SR, return_tensors="pt").input_features
    gen = dict(language="ar", task="transcribe", max_new_tokens=225, num_beams=1)
    if guards:  # the E1 settings
        gen.update(no_repeat_ngram_size=4, repetition_penalty=1.2)
    ids = model.generate(feats.to(DEVICE, dtype=DTYPE), **gen)
    texts = processor.batch_decode(ids, skip_special_tokens=True)
    return " ".join(t.strip() for t in texts).strip()


app = FastAPI(title="Arabic ASR demo", version="1.0")
app.add_middleware(  # the Vite dev server runs on another port
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"]
    + [o.strip().rstrip("/") for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    _load_models()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "device": DEVICE, "models": list(MODELS)}


@app.get("/api/models")
def models() -> list[dict]:
    return [m["info"] for m in MODELS.values()]


@app.post("/api/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    models: str = Form("", description="comma-separated model keys; empty = all"),
    guards: bool = Form(False),
) -> dict:
    keys = [k for k in models.split(",") if k] or list(MODELS)
    unknown = [k for k in keys if k not in MODELS]
    if unknown:
        raise HTTPException(400, f"unknown model(s): {unknown}; available: {list(MODELS)}")
    audio = _read_audio(await file.read())
    results = []
    for k in keys:
        t0 = time.time()
        text = _transcribe(k, audio, guards)
        results.append({"key": k, "text": text, "seconds": round(time.time() - t0, 2)})
    return {"duration_s": round(len(audio) / SR, 2), "guards": guards, "device": DEVICE, "results": results}


# After `npm run build`, the backend also serves the frontend, so one command runs everything.
# Mounted last, so the /api routes above take priority.
_dist = HERE.parent / "frontend" / "dist"
if _dist.exists():
    app.mount("/", StaticFiles(directory=_dist, html=True), name="frontend")
