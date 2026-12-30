from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any
from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from starlette.testclient import WebSocketTestSession

type Message = dict[str, Any]


class Visitor:
    """Someone in a room, as the browser would be."""

    def __init__(self, socket: WebSocketTestSession) -> None:
        self._socket = socket

    def send(self, message: Message) -> None:
        self._socket.send_json(message)

    def send_text(self, text: str) -> None:
        self._socket.send_text(text)

    def send_bytes(self, content: bytes) -> None:
        self._socket.send_bytes(content)

    def change(self, number: int, change: Message) -> None:
        self.send({"type": "change", "number": number, "change": change})

    def read(self) -> Message:
        message: Message = self._socket.receive_json()
        return message

    def read_until(self, message_type: str) -> list[Message]:
        messages = [self.read()]
        while messages[-1]["type"] != message_type:
            messages.append(self.read())
        return messages

    def catch_up(self) -> list[Message]:
        """What was already on its way. The answer to a ping comes after all of it."""
        self.send({"type": "ping"})
        return self.read_until("pong")[:-1]


def get_owner_ticket(client: TestClient, project: dict[str, Any]) -> str:
    response = client.post(f"/api/projects/{project['id']}/ticket")
    assert response.status_code == 201
    ticket: str = response.json()["ticket"]
    return ticket


def get_guest_ticket(client: TestClient, invite_token: str) -> str:
    response = client.post(f"/api/invites/{invite_token}/ticket")
    assert response.status_code == 201
    ticket: str = response.json()["ticket"]
    return ticket


def invite(client: TestClient, project: dict[str, Any]) -> str:
    response = client.put(f"/api/projects/{project['id']}/invite")
    assert response.status_code == 200
    token: str = response.json()["inviteToken"]
    return token


@contextmanager
def visit(client: TestClient, ticket: str, page: UUID | None = None) -> Iterator[Visitor]:
    with client.websocket_connect("/api/room") as socket:
        visitor = Visitor(socket)
        visitor.send({"type": "join", "ticket": ticket, "client": str(page or uuid4())})
        yield visitor
