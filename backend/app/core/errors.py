from pydantic import BaseModel


class DomainError(Exception):
    """A request that breaks a rule of the domain. Its message is sent to the client."""


class ErrorResponse(BaseModel):
    """The body of every error, with the same shape that FastAPI gives to its own."""

    detail: str
