"""2 train service check: active route-2 alerts only, and anything stale or failed is "unavailable"."""
from fastapi.testclient import TestClient

import app
from core import nyc_alerts
from routes import nyc

NOW = 1_800_000_000
STOPS = {"220": "Jackson Av", "237": "Grand Army Plaza"}


def alert(eid, route, start, end, stop="220", direction=1, header="Header"):
    return {"id": eid, "alert": {
        "active_period": [{"start": start, "end": end}],
        "informed_entity": [{"route_id": route, "stop_id": stop, "direction_id": direction}],
        "header_text": {"translation": [{"text": header, "language": "en"}, {"text": f"<p>{header}</p>", "language": "en-html"}]},
        "description_text": {"translation": [{"text": "Take the bus.", "language": "en"}]},
        "transit_realtime.mercury_alert": {"alert_type": "Planned - Stops Skipped", "updated_at": NOW - 100},
    }}


def feed(*entities, age=30):
    return {"header": {"timestamp": NOW - age}, "entity": list(entities)}


def test_only_active_route_2_alerts():
    r = nyc_alerts.route_alerts(feed(
        alert("two-now", "2", NOW - 60, NOW + 60, header="Manhattan-bound [2] skips Jackson Av"),
        alert("four-now", "4", NOW - 60, NOW + 60),
        alert("two-later", "2", NOW + 3600, NOW + 7200),
    ), NOW, STOPS)
    assert r["state"] == "ok"
    assert [a["id"] for a in r["alerts"]] == ["two-now"]
    a = r["alerts"][0]
    assert a["header"] == "Manhattan-bound [2] skips Jackson Av"  # plain text passed through unchanged
    assert a["stops"] == ["Jackson Av"] and a["directions"] == ["toward Flatbush Av-Brooklyn College"]


def test_stale_feed_is_unavailable():
    r = nyc_alerts.route_alerts(feed(alert("two-now", "2", NOW - 60, NOW + 60), age=nyc_alerts.STALE_SECONDS + 1), NOW, STOPS)
    assert r["state"] == "unavailable" and "alerts" not in r


def test_route_fetch_failure_and_cache(monkeypatch):
    client = TestClient(app.app)
    monkeypatch.setattr(nyc_alerts, "_cache", {})
    calls = []

    def boom():
        calls.append("x")
        raise OSError("down")

    monkeypatch.setattr(nyc_alerts, "fetch_feed", boom)
    monkeypatch.setattr(nyc_alerts.time, "time", lambda: NOW)
    assert client.get("/api/nyc/alerts").json() == {"state": "unavailable", "reason": "fetch failed", "fetched": None}

    monkeypatch.setattr(nyc_alerts, "fetch_feed", lambda: calls.append("ok") or feed(alert("two-now", "2", NOW - 60, NOW + 60, stop="237")))
    first = client.get("/api/nyc/alerts").json()
    second = client.get("/api/nyc/alerts").json()
    assert first["state"] == "ok" and first["alerts"][0]["stops"] == ["Grand Army Plaza"]
    assert second == first and calls == ["x", "ok"]  # second tap within CACHE_SECONDS reuses the fetch
    assert nyc._stop_names()["237"] == "Grand Army Plaza"
