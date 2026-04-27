import uuid
from datetime import datetime, date
from decimal import Decimal
from pydantic import BaseModel, ConfigDict
from app.models import ProjectStatus, QuoteStatus, QuoteItemType


# ── Customer ──────────────────────────────────────────────────────────────────

class CustomerBase(BaseModel):
    nimi: str
    yhteyshenkilo: str | None = None
    email: str | None = None
    puhelin: str | None = None
    y_tunnus: str | None = None
    osoite: str | None = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(CustomerBase):
    nimi: str | None = None


class CustomerOut(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    created_at: datetime


# ── Project ───────────────────────────────────────────────────────────────────

class ProjectBase(BaseModel):
    nimi: str
    osoite: str | None = None
    status: ProjectStatus = ProjectStatus.tarjous
    alkupvm: date | None = None
    loppupvm: date | None = None


class ProjectCreate(ProjectBase):
    customer_id: uuid.UUID


class ProjectUpdate(ProjectBase):
    nimi: str | None = None
    customer_id: uuid.UUID | None = None


class ProjectOut(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    customer_id: uuid.UUID
    created_at: datetime
    customer: CustomerOut | None = None


# ── Quote ─────────────────────────────────────────────────────────────────────

class QuoteBase(BaseModel):
    kate_prosentti: Decimal = Decimal("0.00")
    status: QuoteStatus = QuoteStatus.luonnos


class QuoteCreate(QuoteBase):
    pass


class QuoteUpdate(QuoteBase):
    kate_prosentti: Decimal | None = None
    status: QuoteStatus | None = None


class QuoteOut(QuoteBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    project_id: uuid.UUID
    versio: int
    kustannusarvio: Decimal
    urakkahinta: Decimal
    kate_eur: Decimal
    created_at: datetime


class QuoteSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    project_id: uuid.UUID
    versio: int
    kate_prosentti: Decimal
    kustannusarvio: Decimal
    urakkahinta: Decimal
    kate_eur: Decimal
    status: QuoteStatus
    created_at: datetime
    items: list["QuoteItemOut"]


# ── QuoteItem ─────────────────────────────────────────────────────────────────

class QuoteItemBase(BaseModel):
    nimike: str
    tyyppi: QuoteItemType = QuoteItemType.tyo
    maara: Decimal = Decimal("0.000")
    yksikko: str | None = None
    a_hinta: Decimal = Decimal("0.00")
    jarjestys: int = 0
    material_id: uuid.UUID | None = None


class QuoteItemCreate(QuoteItemBase):
    pass


class QuoteItemUpdate(QuoteItemBase):
    nimike: str | None = None
    maara: Decimal | None = None
    a_hinta: Decimal | None = None
    jarjestys: int | None = None


class QuoteItemOut(QuoteItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    quote_id: uuid.UUID
    yhteensa: Decimal
    created_at: datetime


# ── Material ──────────────────────────────────────────────────────────────────

class MaterialBase(BaseModel):
    nimi: str
    yksikko: str | None = None
    a_hinta: Decimal = Decimal("0.00")
    toimittaja: str | None = None


class MaterialCreate(MaterialBase):
    pass


class MaterialUpdate(MaterialBase):
    nimi: str | None = None
    a_hinta: Decimal | None = None


class MaterialOut(MaterialBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    paivitetty_at: datetime
    created_at: datetime


QuoteSummary.model_rebuild()
