from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import customers, projects, quotes, quote_items, materials

app = FastAPI(title="TOJ Lite API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(customers.router)
app.include_router(projects.router)
app.include_router(quotes.router)
app.include_router(quote_items.router)
app.include_router(materials.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
