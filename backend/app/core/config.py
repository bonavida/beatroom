from pydantic import PostgresDsn
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from `BEATROOM_*` environment variables."""

    model_config = SettingsConfigDict(env_prefix="BEATROOM_")

    # Development credentials, matching compose.yaml.
    database_url: PostgresDsn = PostgresDsn(
        "postgresql+asyncpg://beatroom:beatroom@localhost:5432/beatroom"
    )
