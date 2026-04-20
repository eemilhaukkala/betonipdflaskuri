import uuid
from datetime import datetime, date
from decimal import Decimal
from sqlalchemy import String, ForeignKey, Integer, Numeric, Date, DateTime, Enum as SAEnum, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import enum


class ProjectStatus(str, enum.Enum):
    tarjous = "tarjous"
    tilattu = "tilattu"
    kaynnissa = "kaynnissa"
    valmis = "valmis"


class QuoteStatus(str, enum.Enum):
    luonnos = "luonnos"
    lahetetty = "lahetetty"
    hyvaksytty = "hyvaksytty"
    hylatty = "hylatty"


class QuoteItemType(str, enum.Enum):
    tyo = "tyo"
    materiaali = "materiaali"
    aliurakka = "aliurakka"


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nimi: Mapped[str] = mapped_column(String(255))
    yhteyshenkilo: Mapped[str | None] = mapped_column(String(255))
    email: Mapped[str | None] = mapped_column(String(255))
    puhelin: Mapped[str | None] = mapped_column(String(50))
    y_tunnus: Mapped[str | None] = mapped_column(String(20))
    osoite: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    projects: Mapped[list["Project"]] = relationship("Project", back_populates="customer", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    customer_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("customers.id", ondelete="CASCADE"))
    nimi: Mapped[str] = mapped_column(String(255))
    osoite: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[ProjectStatus] = mapped_column(SAEnum(ProjectStatus), default=ProjectStatus.tarjous)
    alkupvm: Mapped[date | None] = mapped_column(Date)
    loppupvm: Mapped[date | None] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    customer: Mapped["Customer"] = relationship("Customer", back_populates="projects")
    quotes: Mapped[list["Quote"]] = relationship("Quote", back_populates="project", cascade="all, delete-orphan")


class Quote(Base):
    __tablename__ = "quotes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"))
    versio: Mapped[int] = mapped_column(Integer, default=1)
    kate_prosentti: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal("0.00"))
    kustannusarvio: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    urakkahinta: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    kate_eur: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    status: Mapped[QuoteStatus] = mapped_column(SAEnum(QuoteStatus), default=QuoteStatus.luonnos)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    project: Mapped["Project"] = relationship("Project", back_populates="quotes")
    items: Mapped[list["QuoteItem"]] = relationship("QuoteItem", back_populates="quote", cascade="all, delete-orphan", order_by="QuoteItem.jarjestys")


class QuoteItem(Base):
    __tablename__ = "quote_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    quote_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("quotes.id", ondelete="CASCADE"))
    material_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("materials.id", ondelete="SET NULL"), nullable=True)
    nimike: Mapped[str] = mapped_column(String(255))
    tyyppi: Mapped[QuoteItemType] = mapped_column(SAEnum(QuoteItemType), default=QuoteItemType.tyo)
    maara: Mapped[Decimal] = mapped_column(Numeric(10, 3), default=Decimal("0.000"))
    yksikko: Mapped[str | None] = mapped_column(String(20))
    a_hinta: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    yhteensa: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    jarjestys: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    quote: Mapped["Quote"] = relationship("Quote", back_populates="items")
    material: Mapped["Material | None"] = relationship("Material")


class Material(Base):
    __tablename__ = "materials"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nimi: Mapped[str] = mapped_column(String(255))
    yksikko: Mapped[str | None] = mapped_column(String(20))
    a_hinta: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0.00"))
    toimittaja: Mapped[str | None] = mapped_column(String(255))
    paivitetty_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
