# Optional: backend image for a Docker host (CPU only; needs about 3 GB of RAM for Whisper small + R6).
# The usual way to put Sawt online is start.ps1 -Online (Cloudflare tunnel); see README section 5.
# Model weights are NOT copied in (see .dockerignore): the server downloads them
# from Hugging Face at startup, as set by ASR_MODELS / MODEL_SOURCE_R6 (see app.py).
FROM python:3.12-slim

# HF_HOME under /tmp: some hosts run the container as a non-root user
ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/tmp/hf

WORKDIR /app

# CPU build of PyTorch: much smaller than the CUDA one
RUN pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app.py models.json ./

# Hosts that set $PORT use it; otherwise 8000
CMD ["sh", "-c", "uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
