# Arabic ASR demo: FastAPI backend + React frontend

Record or upload Arabic speech and compare three Whisper models side by side:

| Model | What it is |
|---|---|
| Whisper small (untrained) | OpenAI's original model (R0) |
| R6 | Whisper small fine-tuned on Common Voice Arabic (MSA) |
| R8 | R6 fine-tuned further on MGB-3 Egyptian. Research use only: keep it local or private, never publish its weights |

```
SAWT/
├── backend/          FastAPI: app.py, models.json, requirements.txt, models/R6, models/R8
└── frontend/         React (Vite): src/App.jsx, src/audio.js, src/index.css
```

## Quick start for teammates (from GitHub, Windows)

**Install once:** [Git](https://git-scm.com/download/win), [Python 3.12](https://www.python.org/downloads/) (tick "Add python.exe to PATH" and keep the "py launcher" option), [Node.js 20 or newer](https://nodejs.org/) (LTS) and an up-to-date NVIDIA driver. A GPU is optional: without one everything runs on the CPU, just slower. For a public link also install Cloudflare's tunnel tool (free, no account needed): `winget install --id Cloudflare.cloudflared` (accept the Windows admin prompt).

The commands below are for **PowerShell**. They call the venv's own `python.exe`, so you never need to "activate" it (that avoids the PowerShell execution-policy error).

```powershell
# 1. Get the code
git clone https://github.com/MohamedHafez20/SAWT.git
cd SAWT

# 2. Put the model weights in place (they are NOT in Git, see section 1 below):
#    backend\models\R6\  and  backend\models\R8\  must each contain config.json, model.safetensors, ...
#    For the public link (-Online) only R6 is needed; R8 is only for the local three-model demo.

# 3. Backend: venv, PyTorch with CUDA, requirements (first time only, downloads about 3 GB)
cd backend
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu124
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..

# 4. Start everything with one command (builds the page the first time, then starts the backend)
powershell -ExecutionPolicy Bypass -File .\start.ps1            # local: all three models
powershell -ExecutionPolicy Bypass -File .\start.ps1 -Online    # public HTTPS link (Whisper small + R6)
```

`start.ps1` prints the address when it is ready: http://127.0.0.1:8000 locally, or a `https://....trycloudflare.com` link with `-Online` (section 5). Leave the window open; **Ctrl+C** stops everything. Logs go to the `logs` folder.

**Working on the code** (live reload while you edit): instead of `start.ps1`, run the backend with `.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000` in `backend`, and `npm install` then `npm run dev` in `frontend` (a second window), and open http://localhost:5173.

**Getting updates:** `git pull` in `SAWT`. If `requirements.txt` changed, run the `pip install -r requirements.txt` line again; `start.ps1` rebuilds the page by itself when the frontend changed (run `npm install` in `frontend` if `package.json` changed).

**Common first-run problems**

| Problem | Fix |
|---|---|
| `py` is not recognised, or `python` opens the Microsoft Store | Install Python 3.12 from python.org with the py launcher option, then open a new window |
| `No matching distribution found for torch` | You are on a Python PyTorch does not support yet (for example 3.14): use `py -3.12` as above |
| `/api/health` shows `"device": "cpu"` | Run `.venv\Scripts\python.exe -m pip install --force-reinstall torch --index-url https://download.pytorch.org/whl/cu124` |
| `skipping r6: no model files` in the backend log | The weights are not in `backend\models\R6` (or `R8`): see section 1 |
| `npm` is not recognised | Install Node.js LTS, then open a new window |
| `cloudflared is not installed` | `winget install --id Cloudflare.cloudflared`, then open a new window |
| `Port 8000 is already in use` | A backend is still running in another window: close it, or use `.\start.ps1 -Port 8010` |

## 1. Get the models from Kaggle (once, about 2 GB)

The weights are **not on GitHub** (they are too big, and R8 must never be published). `.gitignore` keeps them out, so each teammate copies them in by hand. Ask Mohamed for access to the Kaggle notebooks, or for a private copy of the two folders (USB or a private Drive link, never a public one).

Each model is a folder of 8 files (`config.json`, `generation_config.json`, `model.safetensors`, `preprocessor_config.json`, `processor_config.json`, `tokenizer.json`, `tokenizer_config.json`, `training_args.bin`). Kaggle sometimes saves `training_args.bin` as `training_args.zip`: either is fine, the app does not need that file to run. The files that matter are `config.json`, `model.safetensors` and the tokenizer/preprocessor files; the backend skips a folder without `config.json`.

| Model | Kaggle notebook | Folder in its Output tab | Put the files in |
|---|---|---|---|
| R6 | `notebooka384a18734` | `arabic-asr/Paper_1/runs/R6/checkpoint/best/` | `backend/models/R6/` |
| R8 | `notebookcaf2fc849f` | `arabic-asr/Paper_1/runs/R8/checkpoint/best/` | `backend/models/R8/` |

Download each file from the Output tab (click it, open the link). Alternatively, with the Kaggle CLI set up:
`kaggle kernels output mohamedhafez0001/notebooka384a18734 -p kaggle_r6`, then copy the `best/` files across.

Whisper small (untrained) downloads by itself from Hugging Face the first time the backend starts.
A model folder without model files is skipped with a warning, so the app also runs with only some of them.

## 2. Backend (Windows, Git Bash)

Same steps as the quick start, for Git Bash:

```bash
cd SAWT/backend
py -3.12 -m venv .venv
source .venv/Scripts/activate
pip install torch --index-url https://download.pytorch.org/whl/cu124   # GPU build; see pytorch.org if this fails
pip install -r requirements.txt
uvicorn app:app --host 127.0.0.1 --port 8000
```

Wait for three `loaded ...` lines. Check http://127.0.0.1:8000/api/health: it should list the three models and `"device": "cuda"`.
Interactive API docs: http://127.0.0.1:8000/docs

## 3. Frontend

In a second terminal:

```bash
cd SAWT/frontend
npm install
npm run dev
```

Open http://localhost:5173. Calls to `/api` are forwarded to the backend on port 8000.

**One-process option:** run `npm run build` once. The backend then serves the built page itself at http://127.0.0.1:8000, so only `uvicorn` needs to run.

## 4. Offline for the presentation

Start the backend once while online so Whisper small is cached. After that:

```bash
HF_HUB_OFFLINE=1 uvicorn app:app --host 127.0.0.1 --port 8000     # PowerShell: $env:HF_HUB_OFFLINE=1
```

Record a 1-minute screen video of the app working as a backup.

## 5. Public link with a Cloudflare tunnel (free)

`start.ps1 -Online` runs the demo on **your own laptop** and gives it a public HTTPS address through a free
[Cloudflare quick tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/)
(no Cloudflare account, no domain, no card). The laptop is the server: the models run on its GPU, nothing is uploaded,
and Cloudflare only forwards visitors to it. The page and the API share the one link, and the microphone works because it is HTTPS.

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1 -Online
```

- **Only Whisper small and R6** are loaded with `-Online`. R8 is research use only (MGB-3) and is never on a public link; for all three models use the local demo (`.\start.ps1`).
- **The link works while the window is open** and the laptop is awake and online. Set Windows to never sleep while plugged in (Settings, System, Power) for a long session.
- **The link changes every time you start.** Send the new one to whoever needs it. Anyone with the link can use the demo while it runs.
- **Any teammate can host it.** On another laptop: do the quick start (steps 1 to 3, with at least the R6 files), install cloudflared, then run the same command. Without an NVIDIA GPU it runs on the CPU: a few seconds per model instead of about 0.3 s.
- Quick tunnels are meant for demos and testing (no uptime guarantee); for a presentation, start it a few minutes early and test the link once.

**Other hosts.** `backend/Dockerfile` builds a CPU-only image of the backend (no weights inside), with the settings `ASR_MODELS`, `MODEL_SOURCE_R6` and `ALLOWED_ORIGINS` described at the top of `backend/app.py`. A server needs about 3 GB of RAM for Whisper small and R6 unchanged (measured); Railway's trial (1 GB) and Hugging Face's free Docker Spaces (now PRO only) are not enough.

## Design

Dark, cinematic, built around sound: a particle sphere in the hero turns slowly and ripples with your voice while you record, and the record button sits at its centre. Results are shown as lanes in a multi-track view (one lane per model, the same waveform in each, with a shared playhead), and words only one model heard are underlined. Stack: React, Tailwind CSS v4 (`@tailwindcss/vite`), GSAP + `@gsap/react`; fonts bundled through Fontsource so it works offline.

| File | What |
|---|---|
| `src/index.css` | colours and fonts (`@theme`), shared styles |
| `src/components/Preloader.jsx` | "Hello, I'm Sawt" and a progress line; waits for the backend |
| `src/components/Hero.jsx` + `Sphere.jsx` | headline, voice-reactive sphere, record / upload |
| `src/components/Mix.jsx` | play the clip, pick models, loop guards, transcribe; one lane per model |
| `src/components/Dialects.jsx` | WER across 8 dialects, west to east (untrained vs R6, Casablanca test) |
| `src/components/Models.jsx` | each model's test WERs, counting up on scroll |

## API

| Method | Path | What |
|---|---|---|
| GET | `/api/health` | status, device, loaded models |
| GET | `/api/models` | model names, descriptions, test WERs |
| POST | `/api/transcribe` | form fields: `file` (audio), `models` (comma-separated keys, empty = all), `guards` (`true`/`false`) → `{duration_s, device, guards, results: [{key, text, seconds}]}` |

- Audio: the frontend converts anything the browser can decode to 16 kHz mono WAV. The backend accepts WAV, FLAC, OGG and MP3, from 0.3 s to 3 minutes. Audio longer than 30 s is split into 30 s pieces.
- Decoding: Arabic forced, greedy, 225 tokens per piece, the same settings as our test runs. `guards=true` adds our E1 repetition guards (`no_repeat_ngram_size=4`, `repetition_penalty=1.2`).
- Models and their WER figures are listed in `backend/models.json`.

## Troubleshooting

| Problem | Fix |
|---|---|
| `"device": "cpu"` | torch was installed without CUDA: reinstall it with the `--index-url` line above |
| Out of GPU memory | remove one model from `models.json` (three small models use about 1.5 GB in fp16) |
| "Cannot reach the backend" in the page | uvicorn is not running on port 8000 |
| Microphone does nothing | the browser blocked it: allow the microphone for localhost |
