import uuid
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import Quote, QuoteItem, Project
from app.schemas import QuoteCreate, QuoteUpdate, QuoteOut, QuoteSummary

router = APIRouter(tags=["quotes"])


async def _recalculate(quote: Quote, db: AsyncSession) -> None:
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


async def _load_quote(quote_id: uuid.UUID, db: AsyncSession) -> Quote:
    result = await db.execute(
        select(Quote)
        .options(selectinload(Quote.items))
        .where(Quote.id == quote_id)
    )
    quote = result.scalar_one_or_none()
    if not quote:
        raise HTTPException(404, "Tarjous ei löydy")
    return quote


# ── Project sub-resource ──────────────────────────────────────────────────────

@router.get("/projects/{project_id}/quotes", response_model=list[QuoteOut])
async def list_quotes(project_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Quote).where(Quote.project_id == project_id).order_by(Quote.versio)
    )
    return result.scalars().all()


@router.post("/projects/{project_id}/quotes", response_model=QuoteOut, status_code=201)
async def create_quote(project_id: uuid.UUID, payload: QuoteCreate, db: AsyncSession = Depends(get_db)):
    project = await db.get(Project, project_id)
    if not project:
        raise HTTPException(404, "Projekti ei löydy")
    result = await db.execute(
        select(func.max(Quote.versio)).where(Quote.project_id == project_id)
    )
    max_versio = result.scalar() or 0
    quote = Quote(
        project_id=project_id,
        versio=max_versio + 1,
        **payload.model_dump(),
    )
    db.add(quote)
    await db.commit()
    await db.refresh(quote)
    return quote


# ── Quote CRUD ────────────────────────────────────────────────────────────────

@router.get("/quotes/{quote_id}", response_model=QuoteOut)
async def get_quote(quote_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    return await _load_quote(quote_id, db)


@router.put("/quotes/{quote_id}", response_model=QuoteOut)
async def update_quote(quote_id: uuid.UUID, payload: QuoteUpdate, db: AsyncSession = Depends(get_db)):
    quote = await db.get(Quote, quote_id)
    if not quote:
        raise HTTPException(404, "Tarjous ei löydy")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(quote, field, value)
    await _recalculate(quote, db)
    await db.commit()
    await db.refresh(quote)
    return quote


@router.delete("/quotes/{quote_id}", status_code=204)
async def delete_quote(quote_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    quote = await db.get(Quote, quote_id)
    if not quote:
        raise HTTPException(404, "Tarjous ei löydy")
    await db.delete(quote)
    await db.commit()


@router.get("/quotes/{quote_id}/summary", response_model=QuoteSummary)
async def get_quote_summary(quote_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    return await _load_quote(quote_id, db)
