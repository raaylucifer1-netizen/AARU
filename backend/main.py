"""FastAPI application entrypoint with preloaded AI Engine lifespan and strict CORS."""

from contextlib import asynccontextmanager
from pathlib import Path
import sys
from typing import List

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))
_PYDEPS_DIR = ROOT_DIR / ".pydeps"
if _PYDEPS_DIR.is_dir() and str(_PYDEPS_DIR) not in sys.path:
    sys.path.insert(0, str(_PYDEPS_DIR))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from aaru import PersonaRetriever, Stage1Predictor, UniversalMarketSimulator

from .routers.auth import router as auth_router
from .routers.engine import router as engine_router
from .routers.studio_app import router as studio_router
from .security import get_env


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize DuckDB connection, PyTorch Two-Tower weights, and simulator once on startup."""
    retriever = PersonaRetriever()
    predictor = Stage1Predictor()

    simulator = UniversalMarketSimulator.__new__(UniversalMarketSimulator)
    simulator.sample_size = 10000
    simulator.retriever = retriever
    simulator.predictor = predictor
    from aaru.web_intelligence import WebMarketIntelligence

    simulator.web_intelligence = WebMarketIntelligence()

    app.state.retriever = retriever
    app.state.predictor = predictor
    app.state.simulator = simulator

    yield

    try:
        retriever.con.close()
    except Exception:
        pass


def _allowed_origins() -> List[str]:
    origins = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://localhost:8501",
        "https://aaru-india.vercel.app",
    ]
    frontend_url = get_env("FRONTEND_URL")
    if frontend_url:
        for origin in frontend_url.split(","):
            cleaned = origin.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins


app = FastAPI(
    title="AARU India AI Engine API",
    version="1.0.0",
    description="Decoupled PyTorch Two-Tower + DuckDB 1.47Cr + Gemini Consumer Cognition Engine",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Internal-Secret", "X-Dev-User-Id"],
)

app.include_router(auth_router)
app.include_router(studio_router)
app.include_router(engine_router)

_WEBSITE_DIR = ROOT_DIR / "website"
if _WEBSITE_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(_WEBSITE_DIR), html=True), name="corporate_site")
else:
    @app.get("/", tags=["System"])
    async def root_status():
        return {"service": "AARU India AI Engine", "status": "ok", "health": "/health"}
