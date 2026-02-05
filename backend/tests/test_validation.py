"""validate_content 함수의 단위 테스트."""

import pytest
from fastapi import HTTPException

from app.routers.documents import validate_content

# ---------------------------------------------------------------------------
# 테스트용 fields_meta 픽스처
# ---------------------------------------------------------------------------

FIELDS: list[dict] = [
    {"name": "subject", "type": "text", "required": True, "options": None},
    {"name": "days", "type": "number", "required": True, "options": None},
    {"name": "start_date", "type": "date", "required": False, "options": None},
    {"name": "category", "type": "select", "required": False, "options": ["연구", "업무", "기타"]},
]


# ---------------------------------------------------------------------------
# 정상 경우
# ---------------------------------------------------------------------------


def test_valid_all_fields():
    """모든 필드가 올바르게 채워진 경우 예외 없이 통과한다."""
    validate_content(FIELDS, {
        "subject": "휴가신청",
        "days": "3",
        "start_date": "2026-03-01",
        "category": "업무",
    })


def test_valid_optional_fields_omitted():
    """선택 필드가 빠진 경우에도 통과한다."""
    validate_content(FIELDS, {"subject": "urgent", "days": "1"})


# ---------------------------------------------------------------------------
# 필수 필드 검사
# ---------------------------------------------------------------------------


def test_required_field_missing():
    """필수 필드 값이 완전히 없으면 422를 반환한다."""
    with pytest.raises(HTTPException) as exc_info:
        validate_content(FIELDS, {"days": "2"})  # subject 누락
    assert exc_info.value.status_code == 422
    errors = exc_info.value.detail
    assert any(e["field"] == "subject" for e in errors)


def test_required_field_empty_string():
    """필수 필드가 빈 문자열이면 422를 반환한다."""
    with pytest.raises(HTTPException) as exc_info:
        validate_content(FIELDS, {"subject": "", "days": "5"})
    errors = exc_info.value.detail
    assert any(e["field"] == "subject" for e in errors)


def test_multiple_required_fields_missing():
    """여러 필수 필드가 모두 빠진 경우 각각 에러가 포함된다."""
    with pytest.raises(HTTPException) as exc_info:
        validate_content(FIELDS, {})  # subject, days 모두 누락
    errors = exc_info.value.detail
    fields_with_errors = {e["field"] for e in errors}
    assert "subject" in fields_with_errors
    assert "days" in fields_with_errors


# ---------------------------------------------------------------------------
# 숫자 타입 검사
# ---------------------------------------------------------------------------


def test_number_field_valid_integer():
    """정수 문자열은 숫자 검사를 통과한다."""
    validate_content(FIELDS, {"subject": "x", "days": "10"})


def test_number_field_valid_float():
    """실수 문자열도 숫자 검사를 통과한다."""
    validate_content(FIELDS, {"subject": "x", "days": "2.5"})


def test_number_field_invalid():
    """숫자가 아닌 문자열이면 422를 반환한다."""
    with pytest.raises(HTTPException) as exc_info:
        validate_content(FIELDS, {"subject": "x", "days": "abc"})
    errors = exc_info.value.detail
    assert any(e["field"] == "days" for e in errors)


# ---------------------------------------------------------------------------
# 선택 타입 검사
# ---------------------------------------------------------------------------


def test_select_field_valid_option():
    """허용된 옵션 값이면 통과한다."""
    validate_content(FIELDS, {"subject": "x", "days": "1", "category": "연구"})


def test_select_field_invalid_option():
    """허용되지 않은 옵션 값이면 422를 반환한다."""
    with pytest.raises(HTTPException) as exc_info:
        validate_content(FIELDS, {"subject": "x", "days": "1", "category": "없는카테고리"})
    errors = exc_info.value.detail
    assert any(e["field"] == "category" for e in errors)


def test_select_field_empty_when_optional():
    """선택 필드가 선택적이고 빈 문자열이면 추가 검사를 건너뜀."""
    validate_content(FIELDS, {"subject": "x", "days": "1", "category": ""})


# ---------------------------------------------------------------------------
# 선택적 숫자 필드 검사
# ---------------------------------------------------------------------------


def test_optional_number_field_skips_when_empty():
    """선택적 숫자 필드가 빈 문자열이면 검사를 건너뜀."""
    optional_number = [{"name": "bonus", "type": "number", "required": False, "options": None}]
    validate_content(optional_number, {"bonus": ""})


def test_optional_number_field_validates_when_present():
    """선택적 숫자 필드에 값이 있으면 검사를 수행한다."""
    optional_number = [{"name": "bonus", "type": "number", "required": False, "options": None}]
    with pytest.raises(HTTPException):
        validate_content(optional_number, {"bonus": "not_a_number"})
