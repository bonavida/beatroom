from typing import Any

import pytest
from pydantic import ValidationError

from app.projects.pattern import Pattern
from tests.projects.pattern_cases import CASES, PATTERN, change_pattern


def test_keeps_a_pattern_as_it_is() -> None:
    assert Pattern.model_validate(PATTERN).model_dump(mode="json", by_alias=True) == PATTERN


@pytest.mark.parametrize("case", CASES["valid"], ids=lambda case: case["name"])
def test_accepts(case: dict[str, Any]) -> None:
    Pattern.model_validate(change_pattern(case["path"], case["value"]))


@pytest.mark.parametrize("case", CASES["invalid"], ids=lambda case: case["name"])
def test_rejects(case: dict[str, Any]) -> None:
    with pytest.raises(ValidationError):
        Pattern.model_validate(change_pattern(case["path"], case["value"]))


def test_rejects_anything_that_is_not_part_of_a_pattern() -> None:
    with pytest.raises(ValidationError):
        Pattern.model_validate({**PATTERN, "note": "x" * 1_000_000})
