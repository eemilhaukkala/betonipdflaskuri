import uuid
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models import Quote, QuoteItem, Material
from app.schemas import QuoteItemCreate, QuoteItemUpdate, QuoteItemOut

router = APIRouter(tags=["quote-items"])


async def _recalculate_quote(quote: Quote, db: AsyncSession) -> None:
    result = await db.execute(
        select(func.sum(QuoteItem.yhteensa)).where(QuoteItem.quote_id == quote.id)
    )
    kustannusarvio = result.scalar() or Decimal("0.00")
    kate_p = quote.kate_prosentti or Decimal("0.00")
    if kate_p >= 100:
        kate_p = Decimal("99.99")
    divisor = 1 - kate_p / 100
    urakkahinta = kustannusarvio / divisor if divisor > 0 else kustannusarvio
    kate_eur = urakkahinta - kustannusarvio
    quote.kustannusarvio = kustannusarvio.quantize(Decimal("0.01"))
    quote.urakkahinta = urakkahinta.quantize(Decimal("0.01"))
    quote.kate_eur = kate_eur.quantize(Decimal("0.01"))


@router.get("/quotes/{quote_id}/items", response_model=list[QuoteItemOut])
async def list_items(quote_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(QuoteItem)
        .where(QuoteItem.quote_id == quote_id)
        .order_by(QuoteItem.jarjestys, QuoteItem.created_at)
    )
    return result.scalars().all()


@router.post("/quotes/{quote_id}/items", response_model=QuoteItemOut, status_code=201)
async def create_item(quote_id: uuid.UUID, payload: QuoteItemCreate, db: AsyncSession = Depends(get_db)):
    quote = await db.get(Quote, quote_id)
    if not quote:
        raise HTTPException(404, "Tarjous ei löydy")

    a_hinta = payload.a_hinta
    if payload.material_id:
        material = await db.get(Material, payload.material_id)
        if material:
            a_hinta = material.a_hinta

    yhteensa = (payload.maara * a_hinta).quantize(Decimal("0.01"))
    item = QuoteItem(
        quote_id=quote_id,
        yhteensa=yhteensa,
        a_hinta=a_hinta,
        **{k: v for k, v in payload.model_dump().items() if k != "a_hinta"},
    )
    db.add(item)
    await _recalculate_quote(quote, db)
    await db.commit()
    await db.refresh(item)
    return item


@router.put("/quote-items/{item_id}", response_model=QuoteItemOut)
async def update_item(item_id: uuid.UUID, payload: QuoteItemUpdate, db: AsyncSession = Depends(get_db)):
    item = await db.get(QuoteItem, item_id)
    if not item:
        raise HTTPException(404, "Rivi ei löydy")

    data = payload.model_dump(exclude_none=True)

    if "material_id" in data and data["material_id"]:
        material = await db.get(Material, data["material_id"])
        if material:
            data["a_hinta"] = material.a_hinta

    for field, value in data.items():
        setattr(item, field, value)

    maara = item.maara or Decimal("0")
    a_hinta = item.a_hinta or Decimal("0")
    item.yhteensa = (maara * a_hinta).quantize(Decimal("0.01"))

    quote = await db.get(Quote, item.quote_id)
    if quote:
        await _recalculate_quote(quote, db)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/quote-items/{item_id}", status_code=204)
async def delete_item(item_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    item = await db.get(QuoteItem, item_id)
    if not item:
        raise HTTPException(404, "Rivi ei löydy")
    quote = await db.get(Quote, item.quote_id)
    await db.delete(item)
    if quote:
        await _recalculate_quote(quote, db)
    await db.commit()
