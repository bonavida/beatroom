import asyncio
from contextlib import suppress
from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from pydantic import TypeAdapter, ValidationError

from app.auth.dependencies import CurrentUserDep, OptionalUserDep
from app.core.db import DbDep
from app.core.errors import ErrorResponse
from app.projects import service as projects_service
from app.projects.errors import ProjectNotFound
from app.projects.schemas import LinkToken
from app.rooms.dependencies import LobbyDep
from app.rooms.lobby import MAX_CONNECTIONS, Lobby
from app.rooms.room import Member, Room
from app.rooms.schemas import (
    ByeMessage,
    ByeReason,
    ClientMessage,
    JoinMessage,
    PingMessage,
    PongMessage,
    SendChangeMessage,
    SendPlaceMessage,
    ServerMessage,
    Ticket,
)
from app.rooms.throttle import Throttle
from app.rooms.tickets import Seat

JOIN_TIMEOUT_SECONDS = 10

client_messages: TypeAdapter[ClientMessage] = TypeAdapter(ClientMessage)

router = APIRouter(tags=["rooms"])
# Only documents the messages of the WebSocket, which OpenAPI has no other place for.
messages_router = APIRouter()


@messages_router.post("room", response_model=ServerMessage)
async def exchange_room_messages(message: ClientMessage) -> None:
    """What the browser sends is here as the request, and what the API sends as the response."""


@router.post(
    "/projects/{project_id}/ticket",
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
        status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
    },
)
async def create_owner_ticket(
    project_id: UUID, user: CurrentUserDep, db: DbDep, lobby: LobbyDep
) -> Ticket:
    project = await projects_service.get_project(db, user.id, project_id)
    seat = Seat(project.id, is_owner=True, username=user.username)
    return Ticket(ticket=lobby.tickets.issue(seat))


@router.post(
    "/invites/{invite_token}/ticket",
    status_code=status.HTTP_201_CREATED,
    responses={status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}},
)
async def create_guest_ticket(
    invite_token: LinkToken, user: OptionalUserDep, db: DbDep, lobby: LobbyDep
) -> Ticket:
    """For anyone who has the link. The owner is still the owner when opening it."""
    project = await projects_service.get_invited_project(db, invite_token)
    seat = Seat(
        project.id,
        is_owner=user is not None and user.id == project.owner_id,
        username=user.username if user else None,
    )
    return Ticket(ticket=lobby.tickets.issue(seat))


@router.websocket("/room")
async def visit_room(websocket: WebSocket, lobby: LobbyDep) -> None:
    await websocket.accept()
    if lobby.connection_count >= MAX_CONNECTIONS:
        await websocket.close(status.WS_1013_TRY_AGAIN_LATER)
        return
    lobby.connection_count += 1
    try:
        if joined := await _join(websocket, lobby):
            await _stay(websocket, lobby, *joined)
    # Leaving is how every visit ends.
    except WebSocketDisconnect:
        pass
    finally:
        lobby.connection_count -= 1


async def _receive(websocket: WebSocket) -> ClientMessage | None:
    """Return nothing for a message that this version does not understand."""
    try:
        return client_messages.validate_json(await websocket.receive_text())
    # Starlette raises `KeyError` for a binary message.
    except (ValidationError, KeyError):
        return None


async def _dismiss(websocket: WebSocket, reason: ByeReason) -> None:
    await websocket.send_text(ByeMessage(reason=reason).model_dump_json(by_alias=True))
    await websocket.close()


async def _join(websocket: WebSocket, lobby: Lobby) -> tuple[Room, Member] | None:
    try:
        async with asyncio.timeout(JOIN_TIMEOUT_SECONDS):
            message = await _receive(websocket)
    except TimeoutError:
        await websocket.close(status.WS_1008_POLICY_VIOLATION)
        return None
    if not isinstance(message, JoinMessage):
        await _dismiss(websocket, "outdated")
        return None

    seat = lobby.tickets.redeem(message.ticket)
    if seat is None:
        await websocket.close(status.WS_1008_POLICY_VIOLATION)
        return None
    try:
        room, member = await lobby.join(seat, message.client)
    except ProjectNotFound:
        await _dismiss(websocket, "deleted")
        return None
    if member is None:
        await _dismiss(websocket, "full")
        return None
    return room, member


async def _stay(websocket: WebSocket, lobby: Lobby, room: Room, member: Member) -> None:
    """Attend to someone until they leave, are dismissed, or cannot keep up."""
    tasks = [
        asyncio.create_task(_attend(websocket, lobby, room, member)),
        asyncio.create_task(_send_messages(websocket, member)),
        asyncio.create_task(member.is_too_slow.wait()),
    ]
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    finally:
        lobby.leave(room, member)
        for task in tasks:
            task.cancel()
    # Raises what went wrong, which is usually that they left.
    for task in done:
        task.result()
    # They may have left at the same time.
    with suppress(RuntimeError):
        await websocket.close()


async def _attend(websocket: WebSocket, lobby: Lobby, room: Room, member: Member) -> None:
    throttle = Throttle()
    while True:
        message = await _receive(websocket)
        await throttle.wait()
        match message:
            case SendChangeMessage(number=number, change=change):
                room.change(member, number, change)
                lobby.save_soon(room)
            case SendPlaceMessage(place=place):
                room.move(member, place)
            case PingMessage():
                member.send(PongMessage())
            case _:
                # The connection ends once this is sent.
                member.dismiss("outdated")


async def _send_messages(websocket: WebSocket, member: Member) -> None:
    while (message := await member.outbox.get()) is not None:
        await websocket.send_text(message)
