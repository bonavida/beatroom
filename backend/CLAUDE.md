# Backend

- One package per domain in `app/`, with `router.py`, `schemas.py`, `models.py` and `service.py` as needed. `app/core` has configuration and the database.
- Routers only deal with HTTP. Logic goes in `service.py`, as functions that receive the session. Do not add repositories.
- Services raise domain errors such as `UsernameTaken`, never `HTTPException`. `app/error_handler.py` gives each one its status.
- In code, `db` is the SQLAlchemy session, and `session` is the one of a signed-in user.
- Logs are one line of JSON in production (`app/core/logs.py`). Never put links, usernames or internet addresses in them.
- Keep Pydantic schemas and SQLAlchemy models separate.
- Inject dependencies with `Annotated` aliases, such as `EngineDep`.
- Use `Literal` or `StrEnum` for fixed values. Anything that depends on the environment goes in `Settings`.
- `tests/` mirrors `app/`. Integration tests use a real PostgreSQL database, not a mock. The `client` fixture gives an app with an empty one.
- After changing a model, run `uv run alembic revision --autogenerate --rev-id <next number> -m "<what it does>"` and review the result. Import new `models.py` files in `migrations/env.py`.
- Migrations run when the container starts, while the previous version still answers, so they must not break it.
