"""Pydantic 스키마 유효성 검사 단위 테스트."""

import pytest
from pydantic import ValidationError

from app.routers.schemas import DocTypeCreate, DocTypeUpdate, FieldMeta

# ---------------------------------------------------------------------------
# FieldMeta 검증
# ---------------------------------------------------------------------------


def test_fieldmeta_text_valid():
    f = FieldMeta(id="1", name="title", label="제목", type="text", required=True, options=None)
    assert f.type == "text"
    assert f.options is None


def test_fieldmeta_select_requires_options():
    """select 타입에서 options가 비어있으면 ValidationError."""
    with pytest.raises(ValidationError, match="options"):
        FieldMeta(id="1", name="cat", label="분류", type="select", required=False, options=[])


def test_fieldmeta_select_with_options():
    f = FieldMeta(
        id="1", name="cat", label="분류", type="select", required=False, options=["A", "B"]
    )
    assert f.options == ["A", "B"]


def test_fieldmeta_non_select_rejects_options():
    """text 타입에 options를 넘기면 ValidationError."""
    with pytest.raises(ValidationError, match="options"):
        FieldMeta(id="1", name="x", label="X", type="text", required=False, options=["oops"])


# ---------------------------------------------------------------------------
# DocTypeCreate name 검증
# ---------------------------------------------------------------------------

VALID_NAMES = ["leave_request", "a", "abc123", "my_doc_type_1"]
INVALID_NAMES = ["Leave", "123abc", "_private", "has-dash", "has space", ""]


@pytest.mark.parametrize("name", VALID_NAMES)
def test_doctype_create_valid_name(name: str):
    dt = DocTypeCreate(name=name, title="테스트")
    assert dt.name == name


@pytest.mark.parametrize("name", INVALID_NAMES)
def test_doctype_create_invalid_name(name: str):
    with pytest.raises(ValidationError):
        DocTypeCreate(name=name, title="테스트")


# ---------------------------------------------------------------------------
# DocTypeUpdate name 검증 (None 허용)
# ---------------------------------------------------------------------------


def test_doctype_update_name_none():
    """name이 None이면 검증 통과."""
    dt = DocTypeUpdate(name=None, title="새제목")
    assert dt.name is None


def test_doctype_update_name_valid():
    dt = DocTypeUpdate(name="valid_name")
    assert dt.name == "valid_name"


def test_doctype_update_name_invalid():
    with pytest.raises(ValidationError):
        DocTypeUpdate(name="Invalid!")


# ---------------------------------------------------------------------------
# DocTypeCreate fields_meta 기본값
# ---------------------------------------------------------------------------


def test_doctype_create_empty_fields_default():
    """fields_meta 미제공 시 빈 리스트가 기본값."""
    dt = DocTypeCreate(name="test", title="테스트")
    assert dt.fields_meta == []


def test_doctype_create_with_fields():
    dt = DocTypeCreate(
        name="test",
        title="테스트",
        fields_meta=[
            {
                "id": "f1", "name": "subject", "label": "제목",
                "type": "text", "required": True, "options": None,
            },
        ],
    )
    assert len(dt.fields_meta) == 1
    assert dt.fields_meta[0].name == "subject"
