"""Active MTA service alerts for the 2 train, fetched on request through this server.

MTA's feed terms require apps to serve the data from a non-MTA server, forbid modifying it, and
require a lag notice. So the browser never calls MTA: one route fetches the GTFS-RT alerts JSON,
keeps route-2 alerts that are active now, and passes their text through unchanged.
"""

import json
import threading
import time
import urllib.request

FEED_URL = "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/camsys%2Fsubway-alerts.json"
USER_AGENT = "Cloudtransition-dashboard/1 (personal, single user)"
TIMEOUT = 15
CACHE_SECONDS = 60
STALE_SECONDS = 600  # a feed header older than this is treated as unavailable
ROUTE = "2"
# GTFS direction_id on the 2: 0 = northbound (toward Wakefield), 1 = southbound (toward Flatbush).
DIRECTIONS = {0: "toward Wakefield-241 St", 1: "toward Flatbush Av-Brooklyn College"}

_lock = threading.Lock()
_cache: dict = {}


def _text(block, language="en"):
    for item in (block or {}).get("translation", []):
        if item.get("language") == language:
            return item.get("text", "")
    return ""


def _active(alert, now):
    periods = alert.get("active_period") or []
    if not periods:
        return True
    return any(int(p.get("start", 0)) <= now < int(p.get("end") or 2**62) for p in periods)


def route_alerts(feed, now, stop_names):
    """Pure filter: route-2 alerts active at `now` (epoch seconds), with stops and directions named."""
    header_time = int(feed.get("header", {}).get("timestamp", 0))
    if not header_time or now - header_time > STALE_SECONDS:
        return {"state": "unavailable", "reason": "stale", "feed_time": header_time or None}
    alerts = []
    for entity in feed.get("entity", []):
        alert = entity.get("alert") or {}
        informed = [ie for ie in alert.get("informed_entity", []) if ie.get("route_id") == ROUTE]
        if not informed or not _active(alert, now):
            continue
        stops = sorted({stop_names[ie["stop_id"]] for ie in informed if ie.get("stop_id") in stop_names})
        directions = sorted({DIRECTIONS[ie["direction_id"]] for ie in informed if ie.get("direction_id") in DIRECTIONS})
        mercury = alert.get("transit_realtime.mercury_alert", {})
        alerts.append({
            "id": entity.get("id"),
            "type": mercury.get("alert_type"),
            "header": _text(alert.get("header_text")),
            "description": _text(alert.get("description_text")),
            "period": _text(mercury.get("human_readable_active_period")),
            "updated": mercury.get("updated_at") or mercury.get("created_at"),
            "stops": stops,
            "directions": directions,
        })
    return {"state": "ok", "feed_time": header_time, "alerts": alerts}


def fetch_feed():
    req = urllib.request.Request(FEED_URL, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        if resp.status != 200:
            raise OSError(f"HTTP {resp.status}")
        return json.loads(resp.read())


def current(stop_names, now=None):
    """Cached for CACHE_SECONDS so repeated taps do not refetch; never polls on its own."""
    now = int(now if now is not None else time.time())
    with _lock:
        if _cache.get("fetched") and now - _cache["fetched"] < CACHE_SECONDS:
            feed, fetched = _cache["feed"], _cache["fetched"]
        else:
            try:
                feed = fetch_feed()
            except Exception:
                return {"state": "unavailable", "reason": "fetch failed", "fetched": None}
            _cache.update(feed=feed, fetched=now)
            fetched = now
    result = route_alerts(feed, now, stop_names)
    result["fetched"] = fetched
    return result
