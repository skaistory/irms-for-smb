import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.keycloak import get_current_user
from ..database.engine import get_db
from ..database.models import DocType
from .schemas import DocTypeCreate, DocTypeResponse, DocTypeUpdate

router = APIRouter(prefix="/api/doc-types", tags=["doc-types"])


async def _fetch_doc_type(db: AsyncSession, doc_type_id: str) -> DocType:
    result = await db.execute(select(DocType).where(DocType.id == doc_type_id))
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="DocType not found")
    return row


@router.get("", response_model=list[DocTypeResponse])
async def list_doc_types(db: AsyncSession = Depends(get_db)) -> list[DocType]:
    result = await db.execute(select(DocType).order_by(DocType.created_at.asc()))
    return list(result.scalars().all())


@router.get("/{doc_type_id}", response_model=DocTypeResponse)
async def get_doc_type(doc_type_id: str, db: AsyncSession = Depends(get_db)) -> DocType:
    return await _fetch_doc_type(db, doc_type_id)


@router.post("", response_model=DocTypeResponse, status_code=status.HTTP_201_CREATED)
async def create_doc_type(
    body: DocTypeCreate,
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
) -> DocType:
    # 중복 이름 검사
    result = await db.execute(select(DocType).where(DocType.name == body.name))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail="A DocType with this name already exists")

    row = DocType(
        id=str(uuid.uuid4()),
        name=body.name,
        title=body.title,
        fields_meta=[f.model_dump() for f in body.fields_meta],
    )
    db.add(row)
    await db.flush()
    return row


@router.put("/{doc_type_id}", response_model=DocTypeResponse)
async def update_doc_type(
    doc_type_id: str,
    body: DocTypeUpdate,
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
) -> DocType:
    row = await _fetch_doc_type(db, doc_type_id)

    if body.name is not None:
        if body.name != row.name:
            dup = await db.execute(select(DocType).where(DocType.name == body.name))
            if dup.scalar_one_or_none() is not None:
                raise HTTPException(status_code=409, detail="A DocType with this name already exists")
        row.name = body.name

    if body.title is not None:
        row.title = body.title

    if body.fields_meta is not None:
        row.fields_meta = [f.model_dump() for f in body.fields_meta]

    await db.flush()
    return row


@router.delete("/{doc_type_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_doc_type(
    doc_type_id: str,
    db: AsyncSession = Depends(get_db),
    _user: dict = Depends(get_current_user),
) -> Response:
    row = await _fetch_doc_type(db, doc_type_id)
    await db.delete(row)
    await db.flush()
    return Response(status_code=204)
