"""Map tile proxy: bbox and zoom limits, disk cache, stale fallback, and failures that write nothing."""
import os
import time

import pytest
from fastapi.testclient import TestClient

import app
from core import config
from routes import tiles

PNG = tiles.PNG_MAGIC + b"tile"
# Grand Army Plaza (40.675, -73.971) at zoom 15.
GAP = (15, 9650, 12324)


@pytest.fixture
def env(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "TILE_CACHE_DIR", tmp_path / "tile-cache")
    monkeypatch.setattr(tiles, "_cache_bytes", None)
    calls = []
    result = {"body": PNG}

    def fake_fetch(z, x, y):
        calls.append((z, x, y))
        return result["body"]

    monkeypatch.setattr(tiles, "fetch_upstream", fake_fetch)
    return TestClient(app.app), calls, result, tmp_path / "tile-cache"


def url(z, x, y):
    return f"/tiles/osm/{z}/{x}/{y}.png"


def test_first_request_fetches_then_cache_serves(env):
    client, calls, _, cache = env
    first, second = client.get(url(*GAP)), client.get(url(*GAP))
    assert first.status_code == second.status_code == 200
    assert first.content == second.content == PNG
    assert first.headers["content-type"] == "image/png" and first.headers["cache-control"] == "public, max-age=604800"
    assert calls == [GAP] and (cache / "15" / "9650" / "12324.png").read_bytes() == PNG


@pytest.mark.parametrize("path", [
    url(9, 150, 192), url(19, 154432, 197137), url(15, "-1", 12321), url(15, "9652a", 12321),
    url(15, 0, 0),  # far outside the 2 line box
    url(15, 9800, 12321),  # inside the zoom range but east of the box
])
def test_outside_zoom_or_box_is_404_without_fetching(env, path):
    client, calls, _, _ = env
    assert client.get(path).status_code == 404
    assert calls == []


def test_upstream_failure_is_502_and_writes_nothing(env):
    # fetch_upstream returns None for a 403, a non-PNG body and a timeout (tested below).
    client, calls, result, cache = env
    result["body"] = None
    assert client.get(url(*GAP)).status_code == 502
    assert calls == [GAP] and not cache.exists()


def test_fetch_upstream_rejects_bad_responses(monkeypatch):
    class Resp:
        def __init__(self, status, body):
            self.status, self.body = status, body
        def __enter__(self):
            return self
        def __exit__(self, *a):
            return False
        def read(self):
            return self.body

    seen = {}

    def opener(status, body):
        def fake(req, timeout):
            seen["headers"] = dict(req.header_items())
            if status is None:
                raise TimeoutError()
            return Resp(status, body)
        return fake

    monkeypatch.setattr(tiles.urllib.request, "urlopen", opener(403, b"<html>Access blocked</html>"))
    assert tiles.fetch_upstream(*GAP) is None
    assert seen["headers"] == {"User-agent": config.TILE_USER_AGENT}  # no Referer, cookies or client headers
    monkeypatch.setattr(tiles.urllib.request, "urlopen", opener(200, b"<html>not a png</html>"))
    assert tiles.fetch_upstream(*GAP) is None
    monkeypatch.setattr(tiles.urllib.request, "urlopen", opener(None, b""))
    assert tiles.fetch_upstream(*GAP) is None
    monkeypatch.setattr(tiles.urllib.request, "urlopen", opener(200, PNG))
    assert tiles.fetch_upstream(*GAP) == PNG


def test_stale_tile_served_when_refetch_fails(env):
    client, calls, result, cache = env
    client.get(url(*GAP))
    old = time.time() - config.TILE_MAX_AGE_SECONDS - 60
    path = cache / "15" / "9650" / "12324.png"
    os.utime(path, (old, old))
    result["body"] = None
    stale = client.get(url(*GAP))
    assert stale.status_code == 200 and stale.content == PNG and len(calls) == 2


def test_cache_cap_stops_writing_but_still_serves(env, monkeypatch):
    client, calls, _, cache = env
    monkeypatch.setattr(config, "TILE_CACHE_MAX_BYTES", len(PNG) - 1)
    assert client.get(url(*GAP)).content == PNG
    assert not (cache / "15" / "9650" / "12324.png").exists()
