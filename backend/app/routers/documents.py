import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.keycloak import get_current_user
from ..database.engine import get_db
from ..database.models import DocType, Document
from .schemas import DocumentCreate, DocumentResponse, DocumentUpdate

router = APIRouter(prefix="/api/doc-types", tags=["documents"])


def validate_content(fields_meta: list[dict], content: dict) -> None:
    """문서 컨텐츠를 DocType의 fields_meta 정의에 대해 검증한다.

    검증 실패 시 HTTPException(422)을 발생시킨다.
    """
    errors: list[dict] = []

    for field in fields_meta:
        name = field["name"]
        value = content.get(name)

        # 필수 필드 검사
        if field["required"]:
            if value is None or value == "":
                errors.append({"field": name, "error": "This field is required"})
                continue

        # 값이 없고 필수가 아니면 추가 검사 건너뛰기
        if value is None or value == "":
            continue

        # 숫자 타입 검사
        if field["type"] == "number":
            try:
                float(value)
            except (ValueError, TypeError):
                errors.append({"field": name, "error": "Must be a valid number"})

        # 선택 타입 검사
        if field["type"] == "select":
            if value not in field.get("options", []):
                errors.append({"field": name, "error": f"Must be one of: {field.get('options', [])}"})

    if errors:
        raise HTTPException(status_code=422, detail=errors)


async def _fetch_doc_type(db: AsyncSession, doc_type_id: str) -> DocType:
    result = await db.execute(select(DocType).where(DocType.id == doc_type_id))
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="DocType not found")
    return row


@router.get("/{doc_type_id}/documents", response_model=list[DocumentResponse])
async def list_documents(
    doc_type_id: str, db: AsyncSession = Depends(get_db)
) -> list[Document]:
    await _fetch_doc_type(db, doc_type_id)
    result = await db.execute(
        select(Document)
        .where(Document.doc_type_id == doc_type_id)
        .order_by(Document.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("/{doc_type_id}/documents/{document_id}", response_model=DocumentResponse)
async def get_document(
    doc_type_id: str, document_id: str, db: AsyncSession = Depends(get_db)
) -> Document:
    await _fetch_doc_type(db, doc_type_id)
    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.doc_type_id == doc_type_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return row


@router.post("/{doc_type_id}/documents", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def create_document(
    doc_type_id: str,
    body: DocumentCreate,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
) -> Document:
    doc_type = await _fetch_doc_type(db, doc_type_id)
    validate_content(doc_type.fields_meta, body.content)

    row = Document(
        id=str(uuid.uuid4()),
        doc_type_id=doc_type_id,
        state="draft",
        content=body.content,
        created_by=user["sub"],
    )
    db.add(row)
    await db.flush()
    await db.refresh(row)
    return row


@router.put("/{doc_type_id}/documents/{document_id}", response_model=DocumentResponse)
async def update_document(
    doc_type_id: str,
    document_id: str,
    body: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
) -> Document:
    doc_type = await _fetch_doc_type(db, doc_type_id)

    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.doc_type_id == doc_type_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Document not found")

    validate_content(doc_type.fields_meta, body.content)
    row.content = body.content
    await db.flush()
    await db.refresh(row)
    return row


@router.delete("/{doc_type_id}/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    doc_type_id: str,
    document_id: str,
    db: AsyncSession = Depends(get_db),
    user: dict = Depends(get_current_user),
) -> Response:
    await _fetch_doc_type(db, doc_type_id)

    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.doc_type_id == doc_type_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Document not found")

    await db.delete(row)
    await db.flush()
    return Response(status_code=204)
