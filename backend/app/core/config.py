from typing import Annotated

from pydantic import Field, PostgresDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from `BEATROOM_*` environment variables."""

    # A wrong value stops the API with an error, which would write it in the logs.
    model_config = SettingsConfigDict(env_prefix="BEATROOM_", hide_input_in_errors=True)

    # Development credentials, matching compose.yaml.
    database_url: PostgresDsn = PostgresDsn(
        "postgresql+asyncpg://beatroom:beatroom@localhost:5432/beatroom"
    )
    # What Vercel adds to the requests that it forwards. An empty one would be easy to guess.
    proxy_secret: Annotated[SecretStr, Field(min_length=32)] | None = None
