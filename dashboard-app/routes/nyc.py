"""NYC Explorer server endpoints."""

import json
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter

from core import nyc_alerts

router = APIRouter()
STATIONS = Path(__file__).resolve().parents[1] / "static" / "nyc-stations.json"


@lru_cache(maxsize=1)
def _stop_names():
    return {s["gtfs"]: s["name"] for s in json.loads(STATIONS.read_text())}


@router.get("/api/nyc/alerts")
def two_train_alerts():
    # Plain def: the blocking upstream fetch runs in FastAPI's threadpool.
    return nyc_alerts.current(_stop_names())
