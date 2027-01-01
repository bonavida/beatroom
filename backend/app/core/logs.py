import json
import logging
import time
import traceback
from datetime import UTC, datetime
from types import TracebackType

from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = logging.getLogger(__name__)


def _describe_error(error: BaseException, trace: TracebackType | None) -> dict[str, object]:
    """Leave the message out, because the ones of the database can quote what a user wrote."""
    return {
        "error": type(error).__name__,
        "trace": [
            f"{frame.filename}:{frame.lineno} {frame.name}" for frame in traceback.extract_tb(trace)
        ],
    }


class JsonFormatter(logging.Formatter):
    """Writes one line of JSON for each record, which is what a host can search in."""

    def format(self, record: logging.LogRecord) -> str:
        line: dict[str, object] = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname.lower(),
            "message": record.getMessage().strip(),
            **getattr(record, "fields", {}),
        }
        if record.exc_info and record.exc_info[1]:
            line |= _describe_error(record.exc_info[1], record.exc_info[2])
        return json.dumps(line)


class RequestLog:
    """Logs what was asked for and how it went, but not who did it.

    It gives the route and never the address, where the token of a shared link opens the beat.
    """

    def __init__(self, app: ASGIApp) -> None:
        self._app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        start = time.perf_counter()
        # What the visitor gets if something breaks before there is an answer.
        status = 500

        async def watch(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self._app(scope, receive, watch)
        finally:
            fields = {
                "method": scope["method"],
                # As its router declares it, so without the "/api" that they all share.
                "route": getattr(scope.get("route"), "path", None),
                "status": status,
                "durationMs": round((time.perf_counter() - start) * 1000),
            }
            logger.info("request", extra={"fields": fields})
