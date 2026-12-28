# Development image: compose.yaml mounts the source code on top of it.
FROM python:3.13-slim

RUN pip install --no-cache-dir uv==0.11.32

ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_LINK_MODE=copy
WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --locked

COPY . .
CMD ["uv", "run", "--locked", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
