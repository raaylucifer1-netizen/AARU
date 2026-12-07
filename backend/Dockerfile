# Build from repository root (d:\AARU):
#   docker build -f backend/Dockerfile -t aaru-ai-engine .
#   docker run -p 8000:8000 --env-file .env aaru-ai-engine

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --default-timeout=300 --retries=10 -r backend/requirements.txt

COPY aaru/ ./aaru/
COPY models/ ./models/
COPY data/ ./data/
COPY backend/ ./backend/

# Hugging Face Spaces runs Docker containers as non-root UID 1000
RUN mkdir -p /app/models /app/results && chmod -R 777 /app/models /app/results

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
