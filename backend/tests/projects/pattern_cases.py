"""The cases that the tests of the frontend also check, so both sides accept the same patterns."""

import copy
import json
from pathlib import Path
from typing import Any

CASES: dict[str, Any] = json.loads(Path(__file__).with_suffix(".json").read_text())

PATTERN: dict[str, Any] = CASES["pattern"]


def replace_values(replacements: list[dict[str, Any]]) -> dict[str, Any]:
    """Replace some values of the example, each at a path such as `tracks.kick.volume`."""
    pattern = copy.deepcopy(PATTERN)
    for replacement in replacements:
        *parents, last = [
            int(key) if key.isdigit() else key for key in replacement["path"].split(".")
        ]
        target: Any = pattern
        for key in parents:
            target = target[key]
        target[last] = replacement["value"]
    return pattern


def change_pattern(path: str, value: object) -> dict[str, Any]:
    return replace_values([{"path": path, "value": value}])
