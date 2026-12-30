from typing import Annotated

from fastapi import Depends
from fastapi.requests import HTTPConnection

from app.rooms.lobby import Lobby


def get_lobby(connection: HTTPConnection) -> Lobby:
    """`HTTPConnection` is what a request and a WebSocket have in common."""
    lobby: Lobby = connection.app.state.lobby
    return lobby


LobbyDep = Annotated[Lobby, Depends(get_lobby)]
