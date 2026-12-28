# Backend

- One package per domain in `app/`, with `router.py`, `schemas.py`, `models.py` and `service.py` as needed. `app/core` has configuration and the database.
- Routers only deal with HTTP. Logic goes in `service.py`, as functions that receive the session. Do not add repositories.
- Services raise domain errors such as `ProjectNotFound`, never `HTTPException`.
- Keep Pydantic schemas and SQLAlchemy models separate.
- Inject dependencies with `Annotated` aliases, such as `EngineDep`.
- Use `Literal` or `StrEnum` for fixed values. Anything that depends on the environment goes in `Settings`.
- `tests/` mirrors `app/`. Integration tests use a real PostgreSQL database, not a mock.
