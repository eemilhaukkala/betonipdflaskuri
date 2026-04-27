# TOJ Lite — Tarjouslaskenta

Rakennusalan tarjouslaskenta-sovellus. FastAPI-backend + React-frontend.

## Rakenne

```
betonipdflaskuri/
├── backend/        FastAPI + SQLAlchemy + Alembic
└── frontend/       React + Vite + TailwindCSS
```

---

## Backend

### Vaatimukset

- Python 3.11+
- PostgreSQL (esim. Supabase)

### Asennus

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Täytä .env-tiedostoon DATABASE_URL
```

### Tietokantamigraatio

```bash
cd backend
alembic upgrade head
```

### Käynnistys

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

API-dokumentaatio: http://localhost:8000/docs

---

## Frontend

### Vaatimukset

- Node.js 18+

### Asennus

```bash
cd frontend
npm install
```

### Käynnistys

```bash
cd frontend
npm run dev
```

Avaa selaimessa: http://localhost:5173

> Frontend ohjaa `/api/*`-pyynnöt automaattisesti backendiin `localhost:8000`.

---

## Ympäristömuuttujat (backend/.env)

```
DATABASE_URL=postgresql+asyncpg://postgres:password@db.your-project.supabase.co:5432/postgres
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

---

## Ominaisuudet

- **Dashboard** — projektikortit statuksen mukaan, KPI-palkki, haku ja suodatus
- **Projektinäkymä** — asiakastiedot, tarjousversioiden lista
- **Tarjouslomake** — inline-editoitava laskentataulu, materiaalikirjasto-dropdown, automaattinen katelaskenta
- **Materiaalipankki** — hinnaston hallinta inline-editoinnilla
- **Asiakkaat** — asiakasrekisteri
- Toast-notifikaatiot virheille ja onnistumisille
- Skeleton-latausindikaattorit
