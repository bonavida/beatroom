FROM python:3.13-slim AS base

RUN pip install --no-cache-dir uv==0.11.32

ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_NO_CACHE=1 PATH="/opt/venv/bin:$PATH"
WORKDIR /app
COPY pyproject.toml uv.lock ./

# compose.yaml mounts the source code on top of this stage.
FROM base AS development
RUN uv sync --locked
COPY . .
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --ws-max-size 4096 --reload"]

# The last stage is what a host builds by default.
FROM base AS production
RUN uv sync --locked --no-dev --compile-bytecode
COPY app ./app
COPY migrations ./migrations
COPY logs.json ./
USER nobody
EXPOSE 8000
# No message of a room is bigger than 4 KB.
# The new version starts only if its migrations work. Until then, the host keeps the old one.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --ws-max-size 4096 --log-config logs.json"]
