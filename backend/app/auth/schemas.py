from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, SecretStr


class Credentials(BaseModel):
    username: Annotated[str, Field(pattern=r"^[A-Za-z0-9_-]{3,20}$")]
    password: Annotated[SecretStr, Field(min_length=8, max_length=128)]


class SignedInUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    username: str
