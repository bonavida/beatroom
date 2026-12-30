from app.core.errors import DomainError


class SoundNotFound(DomainError):
    """Also for a sound of someone else, so as not to tell that it exists."""

    def __init__(self) -> None:
        super().__init__("This sound does not exist")


class InvalidSound(DomainError):
    pass


class SoundTooLarge(DomainError):
    def __init__(self) -> None:
        super().__init__("This file is too large for a sound")


class TooManySounds(DomainError):
    def __init__(self, limit: int) -> None:
        super().__init__(f"An account can have {limit} sounds. Delete one to add another")


class NoRoomForSounds(DomainError):
    def __init__(self) -> None:
        super().__init__("There is no room for more sounds in Beatroom at the moment")
