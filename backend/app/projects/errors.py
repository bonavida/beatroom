from app.core.errors import DomainError


class ProjectNotFound(DomainError):
    """Also for a project of someone else, so as not to tell that it exists."""

    def __init__(self) -> None:
        super().__init__("This project does not exist")


class TooManyProjects(DomainError):
    def __init__(self, limit: int) -> None:
        super().__init__(f"An account can have {limit} projects. Delete one to save another")
