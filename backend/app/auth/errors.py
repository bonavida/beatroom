from app.core.errors import DomainError


class UsernameTaken(DomainError):
    def __init__(self) -> None:
        super().__init__("This username is taken")


class InvalidCredentials(DomainError):
    """The same for an unknown username and a wrong password, so it helps nobody to guess."""

    def __init__(self) -> None:
        super().__init__("Wrong username or password")


class NotSignedIn(DomainError):
    def __init__(self) -> None:
        super().__init__("Sign in to continue")


class TooManyAttempts(DomainError):
    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__("Too many failed attempts. Try again later")
        self.retry_after_seconds = retry_after_seconds
