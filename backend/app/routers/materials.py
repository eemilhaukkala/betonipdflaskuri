import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Material
from app.schemas import MaterialCreate, MaterialUpdate, MaterialOut

router = APIRouter(prefix="/materials", tags=["materials"])


@router.get("", response_model=list[MaterialOut])
async def list_materials(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Material).order_by(Material.nimi))
    return result.scalars().all()


@router.post("", response_model=MaterialOut, status_code=201)
async def create_material(payload: MaterialCreate, db: AsyncSession = Depends(get_db)):
    material = Material(**payload.model_dump())
    db.add(material)
    await db.commit()
    await db.refresh(material)
    return material


@router.get("/{material_id}", response_model=MaterialOut)
async def get_material(material_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    material = await db.get(Material, material_id)
    if not material:
        raise HTTPException(404, "Materiaali ei löydy")
    return material


@router.put("/{material_id}", response_model=MaterialOut)
async def update_material(material_id: uuid.UUID, payload: MaterialUpdate, db: AsyncSession = Depends(get_db)):
    material = await db.get(Material, material_id)
    if not material:
        raise HTTPException(404, "Materiaali ei löydy")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(material, field, value)
    await db.commit()
    await db.refresh(material)
    return material


@router.delete("/{material_id}", status_code=204)
async def delete_material(material_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    material = await db.get(Material, material_id)
    if not material:
        raise HTTPException(404, "Materiaali ei löydy")
    await db.delete(material)
    await db.commit()
