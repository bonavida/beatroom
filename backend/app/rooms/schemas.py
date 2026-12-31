"""The messages of a room. They are part of the OpenAPI schema, so the browser gets their types."""

from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field

from app.core.schemas import CamelModel
from app.projects.changes import PatternChange, StepIndex
from app.projects.pattern import NOTE_COUNT, Pattern, PatternPart, TrackId
from app.sounds.schemas import SoundInfo


class Ticket(CamelModel):
    ticket: str


class Cell(PatternPart):
    row: Annotated[int, Field(ge=0, lt=NOTE_COUNT)]
    step: StepIndex


class Place(PatternPart):
    """Where someone is. A cell and not a position in pixels, because each screen has its size."""

    section: Literal["drums", "bass", "lead"]
    cell: Cell | None


class Person(CamelModel):
    id: int
    name: str
    # Which of the shapes and colors is theirs.
    mark: int
    is_owner: bool
    place: Place | None


class JoinMessage(CamelModel):
    """The first message of a connection. The client is a secret of each page, to recognize it when
    it comes back."""

    type: Literal["join"]
    ticket: str
    client: UUID


class SendChangeMessage(CamelModel):
    """Each page numbers its changes in order, starting at 1."""

    type: Literal["change"]
    number: Annotated[int, Field(ge=1)]
    change: PatternChange


class SendPlaceMessage(CamelModel):
    type: Literal["place"]
    place: Place


class PingMessage(CamelModel):
    type: Literal["ping"]


type ClientMessage = Annotated[
    JoinMessage | SendChangeMessage | SendPlaceMessage | PingMessage, Field(discriminator="type")
]


class WelcomeMessage(CamelModel):
    type: Literal["welcome"] = "welcome"
    you: int
    name: str
    pattern: Pattern
    sounds: dict[TrackId, SoundInfo]
    people: list[Person]
    # The last change of this page that is already in the pattern, or 0.
    last_number: int


class ChangeMessage(CamelModel):
    type: Literal["change"] = "change"
    by: int
    number: int
    change: PatternChange


class SavedMessage(CamelModel):
    """The changes of this page, up to this one, are in the database."""

    type: Literal["saved"] = "saved"
    number: int


class PlaceMessage(CamelModel):
    type: Literal["place"] = "place"
    by: int
    place: Place


class PeopleMessage(CamelModel):
    type: Literal["people"] = "people"
    people: list[Person]


class RenamedMessage(CamelModel):
    type: Literal["renamed"] = "renamed"
    name: str


class SoundsMessage(CamelModel):
    """All of them, when the owner changes one."""

    type: Literal["sounds"] = "sounds"
    sounds: dict[TrackId, SoundInfo]


type ByeReason = Literal["full", "removed", "deleted", "outdated"]


class ByeMessage(CamelModel):
    """Coming back would not help. After any other end of the connection, the page tries again."""

    type: Literal["bye"] = "bye"
    reason: ByeReason


class PongMessage(CamelModel):
    type: Literal["pong"] = "pong"


type ServerMessage = Annotated[
    WelcomeMessage
    | ChangeMessage
    | SavedMessage
    | PlaceMessage
    | PeopleMessage
    | RenamedMessage
    | SoundsMessage
    | ByeMessage
    | PongMessage,
    Field(discriminator="type"),
]
