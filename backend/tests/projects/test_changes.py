import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import TypeAdapter, ValidationError

from app.projects.changes import PatternChange, apply_change
from app.projects.pattern import Pattern
from tests.projects.pattern_cases import PATTERN, replace_values

# The tests of the frontend check the same cases, so both sides end up with the same pattern.
CASES: dict[str, Any] = json.loads(Path(__file__).with_name("change_cases.json").read_text())

change_adapter: TypeAdapter[PatternChange] = TypeAdapter(PatternChange)


def apply_changes(pattern: Pattern, changes: list[dict[str, Any]]) -> Pattern:
    for change in changes:
        pattern = apply_change(pattern, change_adapter.validate_python(change))
    return pattern


def to_json(pattern: Pattern) -> dict[str, Any]:
    return pattern.model_dump(mode="json", by_alias=True)


@pytest.mark.parametrize("case", CASES["valid"], ids=lambda case: case["name"])
def test_applies(case: dict[str, Any]) -> None:
    pattern = apply_changes(Pattern.model_validate(PATTERN), case["changes"])

    assert to_json(pattern) == replace_values(case["expected"])


@pytest.mark.parametrize("case", CASES["valid"], ids=lambda case: case["name"])
def test_applying_the_last_change_again_makes_no_difference(case: dict[str, Any]) -> None:
    pattern = apply_changes(Pattern.model_validate(PATTERN), case["changes"])

    assert apply_changes(pattern, case["changes"][-1:]) == pattern


@pytest.mark.parametrize("case", CASES["valid"], ids=lambda case: case["name"])
def test_leaves_the_original_as_it_was(case: dict[str, Any]) -> None:
    pattern = Pattern.model_validate(PATTERN)
    apply_changes(pattern, case["changes"])

    assert to_json(pattern) == PATTERN


@pytest.mark.parametrize("case", CASES["invalid"], ids=lambda case: case["name"])
def test_rejects(case: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        change_adapter.validate_python(case["change"])
