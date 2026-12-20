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

**Install once:** [Git](https://git-scm.com/download/win), [Python 3.12](https://www.python.org/downloads/) (tick "Add python.exe to PATH" and keep the "py launcher" option), [Node.js 20 or newer](https://nodejs.org/) (LTS) and an up-to-date NVIDIA driver. A GPU is optional: without one everything runs on the CPU, just slower.

The commands below are for **PowerShell**. They call the venv's own `python.exe`, so you never need to "activate" it (that avoids the PowerShell execution-policy error).

```powershell
# 1. Get the code
git clone https://github.com/MohamedHafez20/SAWT.git
cd SAWT

# 2. Put the model weights in place (they are NOT in Git, see section 1 below):
#    backend\models\R6\  and  backend\models\R8\  must each contain config.json, model.safetensors, ...

# 3. Backend: venv, PyTorch with CUDA, requirements (first time only, downloads about 3 GB)
cd backend
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu124
.venv\Scripts\python.exe -m pip install -r requirements.txt

# 4. Start the backend (leave this window open)
.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Wait for the `loaded small`, `loaded r6` and `loaded r8` lines, then open http://127.0.0.1:8000/api/health. It should show `"device": "cuda"` and `["small", "r6", "r8"]`. In a **second** PowerShell window:

```powershell
cd SAWT\frontend
npm install
npm run dev
```

Open http://localhost:5173.

**Later runs** only need the two start commands: `.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000` in `backend`, and `npm run dev` in `frontend`.

**Getting updates:** `git pull` in `SAWT`. If `requirements.txt` or `package.json` changed, run the `pip install -r requirements.txt` or `npm install` line again.

**Common first-run problems**

| Problem | Fix |
|---|---|
| `py` is not recognised, or `python` opens the Microsoft Store | Install Python 3.12 from python.org with the py launcher option, then open a new window |
| `No matching distribution found for torch` | You are on a Python PyTorch does not support yet (for example 3.14): use `py -3.12` as above |
| `/api/health` shows `"device": "cpu"` | Run `.venv\Scripts\python.exe -m pip install --force-reinstall torch --index-url https://download.pytorch.org/whl/cu124` |
| `skipping r6: no model files` in the backend log | The weights are not in `backend\models\R6` (or `R8`): see section 1 |
| `npm` is not recognised | Install Node.js LTS, then open a new window |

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
cd asr-demo/frontend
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

## 5. Online deployment (Vercel + Railway, Whisper small and R6 only)

**R8 is never deployed online**: it is research use only (MGB-3). The online version shows Whisper small and R6; the full three-model demo runs locally.

**What it needs:** about **2.7 GB of RAM** (measured, two models on CPU). Railway has no GPU, so each model takes a few seconds per clip. Railway's free tier is too small for this; it needs the Hobby plan (paid, billed by usage) for as long as it stays online. Vercel's free Hobby plan is enough for the frontend.

**a. Put R6 on Hugging Face** (Railway cannot see your laptop's `models/` folder): create a model repo, for example `MohamedHafez20/sawt-r6`, and upload the files of `backend/models/R6`. A private repo is fine: then also create a read token (Hugging Face → Settings → Access Tokens). Never upload R8.

**b. Backend on Railway:** New Project → Deploy from GitHub repo → `SAWT`. In the service settings set **Root Directory** to `backend` (it builds `backend/Dockerfile`, CPU PyTorch, no weights inside). Add these **Variables**:

| Variable | Value |
|---|---|
| `ASR_MODELS` | `small,r6` |
| `MODEL_SOURCE_R6` | `MohamedHafez20/sawt-r6` (your R6 repo) |
| `HF_TOKEN` | the read token (only if the R6 repo is private) |
| `ALLOWED_ORIGINS` | your Vercel address, for example `https://sawt.vercel.app` (fill in after step c) |

Then Settings → Networking → **Generate Domain**. The first start downloads both models (about 2 GB), so give it a few minutes; `https://<your-railway-domain>/api/health` should then list `small` and `r6`.

**c. Frontend on Vercel:** Add New → Project → import `SAWT`. Set **Root Directory** to `frontend` (Vite is detected), and add the environment variable `VITE_API_URL` = `https://<your-railway-domain>` (no slash at the end). Deploy, then put the Vercel address into Railway's `ALLOWED_ORIGINS` (step b) so the browser may call the backend.

**To stop paying:** remove the Railway service (or the whole project) after the discussion. Vercel can stay up; without the backend it shows "Cannot reach the backend".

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
