FROM python:3.11-slim
WORKDIR /app/backend
COPY backend/pyproject.toml ./
COPY backend/app ./app
COPY backend/alembic ./alembic
COPY backend/alembic.ini ./
RUN pip install --no-cache-dir .
EXPOSE 9000
CMD ["sh","-c","alembic upgrade head && python -c 'from app.seed import seed; seed()' && uvicorn app.main:app --host 0.0.0.0 --port 9000"]
