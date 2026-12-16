"""Map tiles for NYC Explorer, fetched from OpenStreetMap by this server and cached on disk.

The browser never contacts OSM, so OSM never learns the dashboard's hostname. Only tiles that
overlap `config.TILE_BBOX` at the map's zoom levels are served; anything else is a 404 without an
upstream request, so this is not an open proxy. OSM's tile policy asks for an identifying
User-Agent, few parallel connections and no bulk downloading: two fetches at once, on request only.
"""

import math
import os
import tempfile
import threading
import time
import urllib.request

from fastapi import APIRouter
from fastapi.responses import Response

from core import config

router = APIRouter()
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
HEADERS = {"Content-Type": "image/png", "Cache-Control": "public, max-age=604800"}
_upstream = threading.Semaphore(2)
_size_lock = threading.Lock()
_cache_bytes = None  # measured once, then kept current as tiles are written


def _tile_bounds(z, x, y):
    """(south, west, north, east) of a Web Mercator tile."""
    n = 2 ** z
    lng = lambda tx: tx / n * 360 - 180
    lat = lambda ty: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ty / n))))
    return lat(y + 1), lng(x), lat(y), lng(x + 1)


def _allowed(z, x, y):
    lo, hi = config.TILE_ZOOM
    if not (lo <= z <= hi) or not (0 <= x < 2 ** z) or not (0 <= y < 2 ** z):
        return False
    s, w, n, e = _tile_bounds(z, x, y)
    bs, bw, bn, be = config.TILE_BBOX
    return s <= bn and n >= bs and w <= be and e >= bw


def fetch_upstream(z, x, y):
    """Return PNG bytes, or None for any failure (status, body or network)."""
    req = urllib.request.Request(config.TILE_UPSTREAM.format(z=z, x=x, y=y), headers={"User-Agent": config.TILE_USER_AGENT})
    try:
        with _upstream, urllib.request.urlopen(req, timeout=10) as resp:
            body = resp.read()
            return body if resp.status == 200 and body.startswith(PNG_MAGIC) else None
    except Exception:
        return None


def _cache_size():
    global _cache_bytes
    if _cache_bytes is None:
        total = 0
        for root, _, files in os.walk(config.TILE_CACHE_DIR):
            total += sum(os.path.getsize(os.path.join(root, f)) for f in files)
        _cache_bytes = total
    return _cache_bytes


def _store(path, body):
    global _cache_bytes
    with _size_lock:
        old = path.stat().st_size if path.exists() else 0
        if _cache_size() - old + len(body) > config.TILE_CACHE_MAX_BYTES:
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".part")
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.replace(tmp, path)
        _cache_bytes += len(body) - old


@router.get("/tiles/osm/{z}/{x}/{y}.png")
def osm_tile(z: str, x: str, y: str):
    # Plain def: the blocking fetch runs in FastAPI's threadpool. Strings, so a non-integer is a 404.
    if not all(v.isdigit() for v in (z, x, y)) or not _allowed(int(z), int(x), int(y)):
        return Response(status_code=404)
    z, x, y = int(z), int(x), int(y)
    path = config.TILE_CACHE_DIR / str(z) / str(x) / f"{y}.png"
    cached = path.read_bytes() if path.is_file() else None
    if cached and time.time() - path.stat().st_mtime < config.TILE_MAX_AGE_SECONDS:
        return Response(cached, headers=HEADERS)
    body = fetch_upstream(z, x, y)
    if body:
        _store(path, body)
        return Response(body, headers=HEADERS)
    if cached:  # stale beats nothing when OSM is unreachable
        return Response(cached, headers=HEADERS)
    return Response(status_code=502)
