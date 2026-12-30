from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

# Without control characters, which cannot be seen and PostgreSQL does not always accept.
VISIBLE_TEXT = r"^[^\x00-\x1f\x7f]*$"


class CamelModel(BaseModel):
    """Written in camelCase as JSON, like the rest of the code that reads it in the browser."""

    model_config = ConfigDict(
        alias_generator=to_camel, validate_by_name=True, validate_by_alias=True
    )
