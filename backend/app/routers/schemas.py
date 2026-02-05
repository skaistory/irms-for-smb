import re
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, field_validator, model_validator

_NAME_RE = re.compile(r"^[a-z][a-z0-9_]*$")


class FieldMeta(BaseModel):
    id: str
    name: str
    label: str
    type: Literal["text", "number", "date", "select"]
    required: bool
    options: list[str] | None = None

    @model_validator(mode="after")
    def _check_options(self) -> "FieldMeta":
        if self.type == "select":
            if not self.options:
                raise ValueError("select 타입 필드는 options가 비어있지 않아야 합니다")
        else:
            if self.options is not None:
                raise ValueError("options는 select 타입에만 사용할 수 있습니다")
        return self


class DocTypeCreate(BaseModel):
    name: str
    title: str
    fields_meta: list[FieldMeta] = []

    @field_validator("name")
    @classmethod
    def _validate_name(cls, v: str) -> str:
        if not _NAME_RE.match(v):
            raise ValueError("name은 소문자로 시작하고 소문자, 숫자, 밑줄만 사용 가능합니다")
        return v


class DocTypeUpdate(BaseModel):
    name: str | None = None
    title: str | None = None
    fields_meta: list[FieldMeta] | None = None

    @field_validator("name")
    @classmethod
    def _validate_name(cls, v: str | None) -> str | None:
        if v is not None and not _NAME_RE.match(v):
            raise ValueError("name은 소문자로 시작하고 소문자, 숫자, 밑줄만 사용 가능합니다")
        return v


class DocTypeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    title: str
    fields_meta: list[FieldMeta]
    created_at: datetime
    updated_at: datetime


class DocumentCreate(BaseModel):
    content: dict[str, Any]


class DocumentUpdate(BaseModel):
    content: dict[str, Any]


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    doc_type_id: str
    state: str
    content: dict[str, Any]
    created_by: str
    created_at: datetime
    updated_at: datetime
