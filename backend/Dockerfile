# Backend image for Railway (or any Docker host). CPU only: no GPU on Railway.
# Model weights are NOT copied in (see .dockerignore): the server downloads them
# from Hugging Face at startup, as set by ASR_MODELS / MODEL_SOURCE_R6 (see app.py).
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/.hf

WORKDIR /app

# CPU build of PyTorch: much smaller than the CUDA one
RUN pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app.py models.json ./

# Railway sets $PORT; 8000 when run elsewhere
CMD ["sh", "-c", "uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
