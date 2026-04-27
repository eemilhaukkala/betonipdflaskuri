"""initial schema

Revision ID: 0001
Revises:
Create Date: 2024-01-01 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "customers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nimi", sa.String(255), nullable=False),
        sa.Column("yhteyshenkilo", sa.String(255), nullable=True),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("puhelin", sa.String(50), nullable=True),
        sa.Column("y_tunnus", sa.String(20), nullable=True),
        sa.Column("osoite", sa.String(500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "materials",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nimi", sa.String(255), nullable=False),
        sa.Column("yksikko", sa.String(20), nullable=True),
        sa.Column("a_hinta", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("toimittaja", sa.String(255), nullable=True),
        sa.Column("paivitetty_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "projects",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("customer_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("customers.id", ondelete="CASCADE"), nullable=False),
        sa.Column("nimi", sa.String(255), nullable=False),
        sa.Column("osoite", sa.String(500), nullable=True),
        sa.Column("status", sa.Enum("tarjous", "tilattu", "kaynnissa", "valmis", name="projectstatus"), nullable=False, server_default="tarjous"),
        sa.Column("alkupvm", sa.Date, nullable=True),
        sa.Column("loppupvm", sa.Date, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "quotes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("project_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("versio", sa.Integer, nullable=False, server_default="1"),
        sa.Column("kate_prosentti", sa.Numeric(5, 2), nullable=False, server_default="0"),
        sa.Column("kustannusarvio", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("urakkahinta", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("kate_eur", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("status", sa.Enum("luonnos", "lahetetty", "hyvaksytty", "hylatty", name="quotestatus"), nullable=False, server_default="luonnos"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "quote_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("quote_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("quotes.id", ondelete="CASCADE"), nullable=False),
        sa.Column("material_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("materials.id", ondelete="SET NULL"), nullable=True),
        sa.Column("nimike", sa.String(255), nullable=False),
        sa.Column("tyyppi", sa.Enum("tyo", "materiaali", "aliurakka", name="quoteitemtype"), nullable=False, server_default="tyo"),
        sa.Column("maara", sa.Numeric(10, 3), nullable=False, server_default="0"),
        sa.Column("yksikko", sa.String(20), nullable=True),
        sa.Column("a_hinta", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("yhteensa", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("jarjestys", sa.Integer, nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("quote_items")
    op.drop_table("quotes")
    op.drop_table("projects")
    op.drop_table("materials")
    op.drop_table("customers")
    op.execute("DROP TYPE IF EXISTS quoteitemtype")
    op.execute("DROP TYPE IF EXISTS quotestatus")
    op.execute("DROP TYPE IF EXISTS projectstatus")
