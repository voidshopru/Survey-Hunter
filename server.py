"""Survey Hunter API. Live adapters are intentionally opt-in and must be approved."""
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, HttpUrl
from providers import PROVIDER_DIRECTORY

BASE_DIR = Path(__file__).resolve().parent
app = FastAPI(title="Survey Hunter API", version="0.5.0", description="Survey discovery dashboard API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST"], allow_headers=["*"])

class Survey(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=160)
    provider: str = Field(min_length=1, max_length=80)
    reward: float = Field(ge=0)
    currency: str = Field(default="RUB", min_length=3, max_length=3)
    minutes: int = Field(gt=0, le=1440)
    url: HttpUrl
    source: Literal["official_api", "manual"]
    checked_at: datetime

# Add adapters only after confirming API permissions, age and country eligibility.
PROVIDERS: list[dict] = []
SURVEYS: list[Survey] = []
LAST_SCAN: dict = {"status": "not_started", "checked_at": None, "found": 0, "message": "Поиск ещё не запускался."}

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "survey-hunter-api", "version": "0.5.0", "checked_at": datetime.now(timezone.utc).isoformat()}

@app.get("/api/providers")
def providers():
    # Directory entries are informational, not falsely reported as connected.
    return PROVIDER_DIRECTORY + [
        {"id": p["id"], "name": p["name"], "status": p["status"], "kind": p.get("kind", "official_api")}
        for p in PROVIDERS
    ]

@app.get("/api/surveys", response_model=list[Survey])
def surveys():
    return SURVEYS

@app.post("/api/scan")
def scan():
    """Run all configured adapters. No adapters are shipped enabled by default."""
    global LAST_SCAN
    checked = datetime.now(timezone.utc).isoformat()
    found: list[Survey] = []
    # Provider adapters plug into this loop when an approved official API is available.
    for provider in PROVIDERS:
        adapter = provider.get("adapter")
        if adapter is None or provider.get("status") != "connected":
            continue
        try:
            found.extend(adapter.fetch_surveys())
        except Exception:
            provider["status"] = "error"
    known = {s.id for s in SURVEYS}
    added = [s for s in found if s.id not in known]
    SURVEYS.extend(added)
    LAST_SCAN = {
        "status": "completed" if PROVIDERS else "access_required",
        "checked_at": checked,
        "found": len(added),
        "message": (f"Найдено новых опросов: {len(added)}." if PROVIDERS else
                    "Проверены варианты интеграции. Пока нет одобренных API-ключей партнёра, поэтому реальные опросы получить нельзя.")
    }
    return LAST_SCAN

@app.get("/api/scan/status")
def scan_status():
    return LAST_SCAN

@app.post("/api/surveys", response_model=Survey)
def add_survey(survey: Survey):
    if any(s.id == survey.id for s in SURVEYS):
        raise HTTPException(status_code=409, detail="Опрос с таким ID уже существует")
    SURVEYS.append(survey)
    return survey

# Serve the frontend from the same origin when running the bundled app.
from fastapi.staticfiles import StaticFiles
app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="frontend")
