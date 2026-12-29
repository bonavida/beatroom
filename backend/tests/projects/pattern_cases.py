"""The cases that the tests of the frontend also check, so both sides accept the same patterns."""

import copy
import json
from pathlib import Path
from typing import Any

CASES: dict[str, Any] = json.loads(Path(__file__).with_suffix(".json").read_text())

PATTERN: dict[str, Any] = CASES["pattern"]


def change_pattern(path: str, value: object) -> dict[str, Any]:
    """Replace one value of the example, such as `tracks.kick.volume`."""
    pattern = copy.deepcopy(PATTERN)
    *parents, last = [int(key) if key.isdigit() else key for key in path.split(".")]
    target: Any = pattern
    for key in parents:
        target = target[key]
    target[last] = value
    return pattern
