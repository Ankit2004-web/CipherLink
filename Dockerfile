FROM node:20-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
COPY --from=frontend /app/web/static/react /app/web/static/react

ENV PORT=8000
ENV PYTHONUNBUFFERED=1
ENV DATABASE_PATH=/app/data/secure_chat.db

RUN mkdir -p /app/data /app/data/flask_sessions

EXPOSE 8000

CMD gunicorn wsgi:app --bind 0.0.0.0:${PORT} --workers 1 --threads 8 --timeout 120
