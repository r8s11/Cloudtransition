"""Isolated provider/policy contracts; no OAuth, network, or real worker service."""
from copy import deepcopy
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import patch

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "dashboard-app"))
import calendar_bridge as bridge
from calendar_google import TASKS_SCOPES, _atomic_json, _read_json
from calendar_model import CalendarError
from core.calendar_sources import annotate
from calendar_tests.fake_google import FakeTasksService, HttpFailure, Request
from core.google_calendar import CalendarService, SubprocessProvider

NOW = datetime(2026, 11, 14, 15, tzinfo=timezone.utc)
CONFIG = {"calendars": ["owned", "reader"], "event_calendar": "owned", "tasklist": "chosen-list", "timezone": "America/New_York", "sources": ["main"]}


class CalendarAPI:
    def __init__(self):
        self.rows = {"owned": [], "reader": []}
        self.remote = {}
        self.inserts = 0
        self.options = []
        self.fail_reads = set()
        self.timeout_create = False
        self.get_error = None
        self.patches = []
        self.patch_error = None

    def calendarList(self):
        class Lists:
            def list(self, **options):
                return Request(lambda: {"items": [{"id": "owned", "summary": "Personal", "accessRole": "owner"}, {"id": "reader", "summary": "Shared", "accessRole": "reader"}, {"id": "writer", "summary": "Not owned", "accessRole": "writer"}]})
        return Lists()

    def events(self):
        outer = self
        class Events:
            def list(self, **options):
                outer.options.append(options)
                def action():
                    if options["calendarId"] in outer.fail_reads:
                        raise HttpFailure(503)
                    offset = int(options.get("pageToken", "0"))
                    rows = outer.rows[options["calendarId"]]
                    response = {"items": deepcopy(rows[offset:offset + 1])}
                    if offset + 1 < len(rows):
                        response["nextPageToken"] = str(offset + 1)
                    return response
                return Request(action)

            def insert(self, *, calendarId, body, **options):
                def action():
                    assert options == {"sendUpdates": "none"}
                    assert "attendees" not in body and "description" not in body
                    outer.inserts += 1
                    if body["id"] in outer.remote:
                        raise HttpFailure(409)
                    remote = {**deepcopy(body), "htmlLink": "https://calendar.google.com/calendar/event?eid=synthetic"}
                    outer.remote[body["id"]] = remote
                    if outer.timeout_create:
                        outer.timeout_create = False
                        raise TimeoutError("provider-private-canary")
                    return remote
                return Request(action)

            def get(self, *, calendarId, eventId):
                def action():
                    if outer.get_error:
                        raise outer.get_error
                    if eventId not in outer.remote:
                        raise HttpFailure(404)
                    return deepcopy(outer.remote[eventId])
                return Request(action)

            def patch(self, *, calendarId, eventId, body, **options):
                request = ConditionalRequest(lambda: apply())
                def apply():
                    outer.patches.append((calendarId, eventId, deepcopy(body), deepcopy(request.headers), options))
                    if outer.patch_error:
                        raise outer.patch_error
                    remote = outer.remote[eventId]
                    if request.headers.get("If-Match") != remote.get("etag"):
                        raise HttpFailure(412)
                    remote.update(deepcopy(body))
                    remote["etag"] = '"updated"'
                    return deepcopy(remote)
                return request
        return Events()


class PolicyProvider:
    def __init__(self):
        self.sent = []
        self.choice_reads = 0
        self.callback = None
        self.results = []

    def choices(self):
        self.choice_reads += 1
        return {"calendars": [{"id": "owned", "name": "Personal", "writable": True}, {"id": "reader", "name": "Shared", "writable": False}], "tasklists": [{"id": "chosen-list", "name": "Actions"}], "errors": {}}

    def agenda(self, config, now):
        return {"items": [], "errors": {}, "updated": now.isoformat()}

    def publish(self, item, config):
        self.sent.append(deepcopy(item))
        if self.callback:
            self.callback()
        return self.results.pop(0) if self.results else {"status": "published", "id": "remote-" + item["key"], "url": "https://tasks.google.com/"}


@pytest.fixture
def source(tmp_path):
    path = tmp_path / "TASKS.md"
    path.write_text("# Actions\n- [ ] " + annotate("Dated action", {"date": "2026-11-16"}) + "\n- [ ] " + annotate("Timed action", {"start": "2026-11-17T14:00", "end": "2026-11-17T15:00", "timezone": "America/New_York"}) + "\n- [ ] Undated action\n")
    (tmp_path / "extra.md").write_text("- [ ] " + annotate("Unselected canary", {"date": "2026-11-18"}) + "\n")
    realms = [{"id": "main", "name": "Tasks", "file": "TASKS.md"}, {"id": "extra", "name": "Extra", "file": "extra.md"}, {"id": "college", "name": "College", "file": "College Planning/records.md"}]
    jobs = "interviews/job-applications.yml"
    return tmp_path, path, realms, jobs


def service(source, provider=None):
    root, _, realms, jobs = source
    return CalendarService(root, realms, jobs, runtime=root / "private-runtime", provider=provider or PolicyProvider(), clock=lambda: NOW)


def activate(instance):
    preview = instance.preview(CONFIG)
    instance.enable(CONFIG, preview["review"])
    return preview


def test_agenda(tmp_path, monkeypatch):
    calendar, tasks = CalendarAPI(), FakeTasksService()
    calendar.rows["owned"] = [
        {"id": "all-day", "summary": "All day", "start": {"date": "2026-11-14"}, "end": {"date": "2026-11-16"}, "htmlLink": "https://calendar.google.com/calendar/event?eid=one"},
        {"id": "instance", "recurringEventId": "series", "summary": "<img src=x onerror=alert(1)>", "start": {"dateTime": "2026-11-15T00:30:00Z"}, "end": {"dateTime": "2026-11-15T01:30:00Z"}, "htmlLink": "javascript:alert(1)"},
        {"id": "missing-title", "start": {"dateTime": "2026-11-16T14:00:00-05:00"}, "end": {"dateTime": "2026-11-16T15:00:00-05:00"}},
        {"id": "cancelled", "status": "cancelled", "start": {"date": "2026-11-15"}, "end": {"date": "2026-11-16"}},
    ]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=tasks)
    published = provider.publish({"key": "a" * 64, "title": "Mapped task", "schedule": {"date": "2026-11-16"}}, CONFIG)
    assert published["status"] == "published"
    tasks.remote.append({"id": "unrelated", "tasklist": "chosen-list", "title": "Existing task", "due": "2026-11-16T00:00:00Z"})
    result = provider.agenda(CONFIG, NOW)
    assert result["state"] == "ready" and result["errors"] == {}
    assert [item["id"] for item in result["items"]] == ["all-day", "instance", published["id"], "unrelated", "missing-title"]
    all_day, occurrence = result["items"][:2]
    assert all_day["start"] == "2026-11-14" and all_day["end"] == "2026-11-16" and all_day["all_day"]
    assert occurrence["start"] == "2026-11-14T19:30:00-05:00"
    assert occurrence["title"].startswith("<img") and occurrence["url"] == ""
    assert result["items"][-1]["title"] == "Untitled event"
    assert result["items"][2]["kind"] == "task"
    assert all(options["singleEvents"] and not options["showDeleted"] for options in calendar.options)
    assert calendar.options[0]["timeMin"] == "2026-11-14T00:00:00-05:00"
    assert calendar.options[0]["timeMax"] == "2026-11-21T00:00:00-05:00"
    calendar.fail_reads.add("reader")
    partial = provider.agenda(CONFIG, NOW)
    assert partial["state"] == "partial" and partial["items"]
    assert partial["errors"] == {"reader": "deferred"}
    assert "canary" not in json.dumps(partial)
    monkeypatch.setattr(bridge, "MAX_PAGES", 1)
    assert provider.agenda(CONFIG, NOW)["truncated"]
    assert calendar.inserts == 0 and tasks.insert_attempts == 1


def test_automatic_policy(source):
    provider = PolicyProvider()
    instance = service(source, provider)
    assert instance.snapshot()["enabled"] is False
    assert not instance.runtime.exists()
    assert instance.run_once()["status"] == "paused" and provider.choice_reads == 0
    preview = instance.preview(CONFIG)
    assert not instance.runtime.exists() and provider.sent == []
    assert {item["title"] for item in preview["backlog"]} == {"Dated action", "Timed action", "Undated action"}
    assert "Unselected canary" not in json.dumps(preview)
    instance.enable(CONFIG, preview["review"])
    instance.run_once()
    assert len(provider.sent) == 2
    assert all(set(item) == {"key", "title", "schedule"} for item in provider.sent)
    assert ["date" in item["schedule"] for item in provider.sent] == [True, False]
    instance.run_once()
    assert len(provider.sent) == 2
    root, path, _, _ = source
    path.write_text("Unrelated line\n" + path.read_text() + "- [ ] " + annotate("Future action", {"date": "2026-11-19"}) + "\n")
    restarted = service(source, provider)
    assert restarted.snapshot()["enabled"]
    restarted.run_once()
    assert len(provider.sent) == 3 and provider.sent[-1]["title"] == "Future action"
    assert (root / "private-runtime" / "policy.json").stat().st_mode & 0o777 == 0o600
    assert instance.runtime.stat().st_mode & 0o777 == 0o700
    assert "Unselected canary" not in (instance.runtime / "policy.json").read_text()
    class StopAfterInterval:
        def __init__(self):
            self.done = False
            self.intervals = []
        def is_set(self):
            return self.done
        def wait(self, seconds):
            self.intervals.append(seconds)
            self.done = True
    restarted._stop = StopAfterInterval()
    restarted._worker()
    assert restarted._stop.intervals == [60] and len(provider.sent) == 3


def test_agenda_service_stale_sources(source):
    provider = PolicyProvider()
    instance = service(source, provider)
    instance.configure(CONFIG)
    event = {"id": "one", "kind": "event", "title": "<b>Text only</b>", "date": "2026-11-15",
             "start": "2026-11-15T10:00:00-05:00", "end": "2026-11-15T11:00:00-05:00",
             "calendar": "owned", "source": "Personal", "all_day": False,
             "url": "javascript:private-canary"}
    provider.agenda = lambda config, now: {"items": [event], "errors": {}, "updated": now.isoformat()}
    first = instance.refresh()
    assert first["agenda"]["state"] == "ready" and first["agenda"]["items"][0]["url"] == ""
    saved = (instance.runtime / "policy.json").read_bytes()
    provider.agenda = lambda config, now: {"items": [], "errors": {"owned": "reconnect"}}
    stale = instance.refresh()
    assert stale["agenda"]["state"] == "stale"
    assert stale["agenda"]["items"][0]["stale"] is True
    assert stale["agenda"]["updated"] == first["agenda"]["updated"]
    assert (instance.runtime / "policy.json").read_bytes() == saved
    assert provider.sent == []


def test_authorization_pauses_only_affected_provider(source):
    provider = PolicyProvider()
    provider.results = [{"status": "reconnect"}, {"status": "published", "id": "event-one"}]
    instance = service(source, provider)
    activate(instance)
    instance.run_once()
    assert len(provider.sent) == 2
    assert {value["kind"]: value["status"] for value in instance.snapshot()["outcomes"]} == {"task": "reconnect", "event": "published"}
    instance.run_once()
    assert len(provider.sent) == 2
    activate(instance)
    instance.run_once()
    assert len(provider.sent) == 3
    assert all(value["status"] == "published" for value in instance.snapshot()["outcomes"])


def test_automatic_policy_pins_legacy_identity(source):
    root, path, realms, jobs = source
    path.write_text('- [ ] Legacy dated <!-- calendar: {"date":"2026-11-16"} -->\n')
    from core.calendar_sources import collect
    before = collect(root, realms, jobs, ["main"])[0]
    assert before["binding"]["identity"] is None
    provider = PolicyProvider()
    instance = service(source, provider)
    activate(instance)
    instance.run_once()
    pinned = collect(root, realms, jobs, ["main"])[0]
    assert pinned["key"] == before["key"] and pinned["binding"]["identity"] == before["key"]
    path.write_text("Moved line\n" + path.read_text().replace("Legacy dated", "Renamed legacy"))
    instance.run_once()
    assert len(provider.sent) == 1
    assert instance.snapshot()["backlog"][0]["status"] == "needs_review"


def test_publication_recovery_preserves_legacy_cli_state(tmp_path):
    from calendar_google import publish as legacy_publish
    from calendar_model import make_preview
    path = tmp_path / "TASKS.md"
    path.write_text("- [ ] Legacy task\n")
    runtime = tmp_path / "private"
    tasks = FakeTasksService()
    preview = make_preview(path, [("1", "2026-11-16")], "chosen-list")
    legacy_publish(preview, preview["approval"], runtime, tasks)
    original = (runtime / "state.json").read_bytes()
    provider = bridge.GoogleProvider(runtime, calendar=CalendarAPI(), tasks=tasks)
    renamed_identity = {"key": "a" * 64, "title": "Legacy task", "schedule": {"date": "2026-11-16"}}
    assert provider.publish(renamed_identity, CONFIG)["status"] == "needs_review"
    same_identity = {**renamed_identity, "key": preview["items"][0]["key"]}
    result = provider.publish(same_identity, CONFIG)
    assert result["status"] == "published" and result["id"] == tasks.remote[0]["id"]
    assert tasks.insert_attempts == 1
    assert (runtime / "state.json").read_bytes() == original


def test_authorization(source, tmp_path, monkeypatch):
    provider = PolicyProvider()
    instance = service(source, provider)
    for changes in ({"sources": ["../../TASKS.md"]}, {"sources": ["college"]}, {"event_calendar": "reader"}, {"event_calendar": "forged"}, {"tasklist": "forged"}, {"timezone": "Not/AZone"}, {"calendars": ["forged"]}):
        with pytest.raises(CalendarError):
            instance.preview({**CONFIG, **changes})
    assert provider.sent == [] and not instance.runtime.exists()
    reviewed = instance.preview(CONFIG)
    with pytest.raises(CalendarError):
        instance.enable(CONFIG, "forged")
    source[1].write_text(source[1].read_text() + "- [ ] Added during review\n")
    with pytest.raises(CalendarError):
        instance.enable(CONFIG, reviewed["review"])
    instance.configure(CONFIG)
    assert not instance.snapshot()["enabled"]
    instance.refresh()
    assert provider.sent == []
    token = tmp_path / "grant" / "events" / "token.json"
    _atomic_json(token, {"scopes": list(TASKS_SCOPES)})
    with pytest.raises(CalendarError, match="incorrect scopes"):
        bridge.calendar_service(tmp_path / "grant")
    assert set(bridge.CALENDAR_SCOPES).isdisjoint(TASKS_SCOPES)
    assert not (tmp_path / "grant" / "token.json").exists()
    calls = []
    def process(argv, **options):
        calls.append((argv, options))
        return SimpleNamespace(returncode=0, stdout='{"calendars":[],"tasklists":[]}', stderr="provider-private-canary")
    monkeypatch.setattr("core.google_calendar.subprocess.run", process)
    SubprocessProvider().choices()
    assert calls[0][0] == [str(ROOT / ".kb-venv/bin/python"), str(ROOT / "calendar_bridge.py"), "choices"]
    assert calls[0][1]["timeout"] == 40 and "shell" not in calls[0][1]
    assert bridge.safe_link("https://calendar.google.com.evil.test/") == ""
    assert bridge.safe_link("https://user@calendar.google.com/") == ""


def test_publication_recovery(tmp_path, monkeypatch):
    calendar, tasks = CalendarAPI(), FakeTasksService()
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=tasks)
    dated = {"key": "b" * 64, "title": "Recover task", "schedule": {"date": "2026-11-16"}}
    tasks.timeout_after_create.add(1)
    assert provider.publish(dated, CONFIG)["status"] == "uncertain"
    assert provider.publish(dated, CONFIG)["status"] == "published"
    assert tasks.insert_attempts == 1
    timed = {"key": "c" * 64, "title": "Recover event", "schedule": {"start": "2026-11-17T14:00", "end": "2026-11-17T15:00", "timezone": "America/New_York"}}
    calendar.timeout_create = True
    assert provider.publish(timed, CONFIG)["status"] == "uncertain"
    calendar.get_error = HttpFailure(401)
    assert provider.publish(timed, CONFIG)["status"] == "reconnect"
    state = _read_json(tmp_path / "private" / "dashboard-publish.json")
    event_record = next(value for value in state["entries"].values() if value["kind"] == "event")
    assert event_record["status"] == "uncertain"
    calendar.get_error = None
    assert provider.publish(timed, CONFIG)["status"] == "published" and calendar.inserts == 1
    assert len(next(iter(calendar.remote))) == 64
    ambiguous = {**dated, "key": "d" * 64}
    tasks.timeout_after_create.add(2)
    assert provider.publish(ambiguous, CONFIG)["status"] == "uncertain"
    tasks.remote.append({**deepcopy(tasks.remote[-1]), "id": "ambiguous-other"})
    assert provider.publish(ambiguous, CONFIG)["status"] == "uncertain" and tasks.insert_attempts == 2
    rate_limited = {**dated, "key": "e" * 64}
    tasks.failures[3] = HttpFailure(429)
    assert provider.publish(rate_limited, CONFIG)["status"] == "deferred"
    assert provider.publish(rate_limited, CONFIG)["status"] == "published"
    original = bridge._atomic_json
    writes = 0
    def fail_success(path, state):
        nonlocal writes
        writes += 1
        if writes == 2:
            raise OSError("local-private-canary")
        return original(path, state)
    pending = {**dated, "key": "f" * 64}
    with patch.object(bridge, "_atomic_json", side_effect=fail_success):
        with pytest.raises(OSError):
            provider.publish(pending, CONFIG)
    attempts = tasks.insert_attempts
    restarted = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=tasks)
    assert restarted.publish(pending, CONFIG)["status"] == "published"
    assert tasks.insert_attempts == attempts


def test_pause_conflicts(source):
    provider = PolicyProvider()
    instance = service(source, provider)
    activate(instance)
    provider.callback = instance.pause
    instance.run_once()
    assert len(provider.sent) == 1
    assert not service(source, provider).snapshot()["enabled"]
    assert service(source, provider).run_once()["status"] == "paused"
    provider.callback = None
    activate(instance)
    instance.run_once()
    assert len(provider.sent) == 2
    original = source[1].read_text()
    source[1].write_text("Line movement\n" + original)
    instance.run_once()
    assert len(provider.sent) == 2
    source[1].write_text(source[1].read_text().replace("Dated action", "Changed title").replace("2026-11-16", "2026-11-20"))
    instance.run_once()
    assert len(provider.sent) == 2
    changed = next(item for item in instance.snapshot()["backlog"] if item["title"] == "Changed title")
    assert changed["status"] == "needs_review" and changed["url"] == "https://tasks.google.com/"
    source[1].write_text(source[1].read_text().replace("- [ ]", "- [x]"))
    instance.run_once()
    assert len(provider.sent) == 2
    instance._pass.acquire()
    try:
        assert instance.run_once()["status"] == "busy"
    finally:
        instance._pass.release()
    instance.configure({**CONFIG, "sources": ["main", "extra"]})
    assert not instance.snapshot()["enabled"]
    instance.run_once()
    assert len(provider.sent) == 2


def test_agenda_calendar_view_without_tasks_grant(source):
    provider = PolicyProvider()
    provider.choices = lambda: {
        "calendars": [{"id": "owned", "name": "Personal", "writable": True}],
        "tasklists": [], "errors": {"tasks": "reconnect"}}
    instance = service(source, provider)
    config = {**CONFIG, "calendars": ["owned"], "tasklist": ""}
    instance.configure(config)
    view = instance.refresh()
    assert view["agenda"]["state"] == "empty"
    assert view["connection"] == {"calendar": "connected", "tasks": "reconnect"}
    assert not view["enabled"] and provider.sent == []
    with pytest.raises(CalendarError):
        instance.preview(config)


def test_automatic_policy_view_save_pauses(source):
    instance = service(source)
    activate(instance)
    assert instance.snapshot()["enabled"] is True
    instance.configure(CONFIG)
    assert instance.snapshot()["enabled"] is False
    assert instance.run_once()["status"] == "paused"


def test_pause_conflicts_visible_without_worker(source):
    _, path, _, _ = source
    provider = PolicyProvider()
    instance = service(source, provider)
    activate(instance)
    instance.run_once()
    instance.pause()
    path.write_text(path.read_text().replace("2026-11-16", "2026-11-18"))
    before = len(provider.sent)
    view = instance.snapshot()
    changed = next(item for item in view["outcomes"] if item["title"] == "Dated action")
    assert changed["status"] == "needs_review" and changed["url"] == "https://tasks.google.com/"
    assert len(provider.sent) == before


@pytest.mark.parametrize("problem", ["missing", "unsafe_permissions"])
def test_authorization_login_reports_setup_prerequisite(tmp_path, capsys, problem):
    client = tmp_path / "calendar-client.json"
    if problem == "unsafe_permissions":
        client.write_text('{"installed":{"client_secret":"private-client-canary"}}')
        client.chmod(0o644)
    result = bridge.main(["calendar-login", "--credentials", str(client)])
    response = json.loads(capsys.readouterr().out)
    assert result == 1 and response["status"] == "unavailable"
    if problem == "missing":
        assert str(client) in response["error"]
    else:
        assert "600" in response["error"]
    assert "private-client-canary" not in json.dumps(response)
    assert not (tmp_path / "token.json").exists()


class ConditionalRequest(Request):
    def __init__(self, action):
        super().__init__(action)
        self.headers = {}


class EditableTasks(FakeTasksService):
    def __init__(self):
        super().__init__()
        self.patches = []
        self.patch_error = None
        self.read_error = None
        self.options = []

    def tasks(self):
        outer, original = self, super().tasks()
        class Tasks:
            insert = original.insert

            def list(self, **options):
                outer.options.append(options)
                if outer.read_error:
                    return Request(lambda: (_ for _ in ()).throw(outer.read_error))
                return original.list(**options)

            def get(self, *, tasklist, task):
                def read():
                    return deepcopy(next(row for row in outer.remote if row["id"] == task and row["tasklist"] == tasklist))
                return Request(read)

            def patch(self, *, tasklist, task, body):
                request = ConditionalRequest(lambda: apply())
                def apply():
                    outer.patches.append((tasklist, task, deepcopy(body), deepcopy(request.headers)))
                    if outer.patch_error:
                        raise outer.patch_error
                    remote = next(row for row in outer.remote if row["id"] == task and row["tasklist"] == tasklist)
                    if request.headers.get("If-Match") != remote["etag"]:
                        raise HttpFailure(412)
                    remote.update(deepcopy(body))
                    remote["etag"] = '"updated"'
                    return deepcopy(remote)
                return request
        return Tasks()


def personal_event(**changes):
    return {"id": "personal", "etag": '"v1"', "status": "confirmed", "eventType": "default",
            "organizer": {"self": True}, "summary": "Original",
            "start": {"dateTime": "2026-11-16T10:00:00-05:00"},
            "end": {"dateTime": "2026-11-16T11:00:00-05:00"},
            "description": "private-canary", "location": "Keep location",
            "extendedProperties": {"private": {"cloudtransition": "keep-marker"}}, **changes}


def task_payload(**changes):
    return {"kind": "task", "id": "existing", "calendar": "chosen-list", "etag": '"v1"',
            "title": "Changed", "date": "", "status": "completed", **changes}


def event_payload(**changes):
    return {"kind": "event", "id": "personal", "calendar": "owned", "etag": '"v1"',
            "title": "Changed", "start": "2026-11-16T14:00", "end": "2026-11-16T15:00", **changes}


def test_existing_tasks_read_independent_of_publication_and_calendar(tmp_path):
    tasks = EditableTasks()
    tasks.remote = [
        {"id": "existing", "tasklist": "chosen-list", "title": "No due date", "etag": '"v1"', "status": "needsAction", "notes": "private-canary"},
        {"id": "done", "tasklist": "chosen-list", "title": "Done", "etag": '"v2"', "status": "completed", "hidden": True},
        {"id": "dated", "tasklist": "chosen-list", "title": "Dated", "etag": '"v3"', "status": "needsAction", "due": "2026-11-16T00:00:00Z"},
        {"id": "deleted", "tasklist": "chosen-list", "title": "Deleted", "deleted": True},
        {"id": "other", "tasklist": "other-list", "title": "Do not expose"},
    ]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=CalendarAPI(), tasks=tasks)
    result = provider.agenda({**CONFIG, "calendars": []}, NOW)
    rows = result["google_tasks"]["items"]
    assert result["google_tasks"]["state"] == "ready"
    assert {row["id"] for row in rows} == {"existing", "done", "dated"}
    assert next(row for row in rows if row["id"] == "existing")["date"] == ""
    assert all(row["editable"] and row["calendar"] == "chosen-list" for row in rows)
    assert [row["id"] for row in result["items"]] == ["dated"]
    assert tasks.options[0]["showCompleted"] and tasks.options[0]["showHidden"]
    assert "private-canary" not in json.dumps(result) and "Do not expose" not in json.dumps(result)
    assert not (tmp_path / "private").exists()


def test_task_edit_patches_only_explicit_fields_preserving_notes(tmp_path):
    tasks = EditableTasks()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original", "etag": '"v1"',
                     "status": "needsAction", "due": "2026-11-16T00:00:00Z",
                     "notes": "keep marker and private notes", "position": "keep-position"}]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=CalendarAPI(), tasks=tasks)
    assert provider.edit(task_payload(), CONFIG) == {"ok": True}
    assert tasks.patches == [("chosen-list", "existing", {"title": "Changed", "due": None, "status": "completed"}, {"If-Match": '"v1"'})]
    assert tasks.remote[0]["notes"] == "keep marker and private notes"
    assert tasks.remote[0]["position"] == "keep-position"
    assert not (tmp_path / "private").exists()


@pytest.mark.parametrize("changes", [
    {"calendar": "other-list"}, {"etag": '"old"'}, {"date": "2026-02-30"},
    {"status": "deleted"}, {"notes": "forged"}, {"title": ""}, {"etag": "bad\r\nheader"},
])
def test_task_edit_rejects_forged_or_stale_without_patch(tmp_path, changes):
    tasks = EditableTasks()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original", "etag": '"v1"', "status": "needsAction"}]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=CalendarAPI(), tasks=tasks)
    with pytest.raises(CalendarError):
        provider.edit(task_payload(**changes), CONFIG)
    assert tasks.patches == []


def test_event_edit_preserves_unrelated_properties_and_local_timezone(tmp_path):
    calendar = CalendarAPI()
    calendar.remote["personal"] = personal_event()
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=EditableTasks())
    assert provider.edit(event_payload(), CONFIG) == {"ok": True}
    _, _, body, headers, options = calendar.patches[0]
    assert body == {"summary": "Changed", "start": {"dateTime": "2026-11-16T14:00:00-05:00", "timeZone": "America/New_York"},
                    "end": {"dateTime": "2026-11-16T15:00:00-05:00", "timeZone": "America/New_York"}}
    assert headers == {"If-Match": '"v1"'} and options == {"sendUpdates": "none"}
    assert calendar.remote["personal"]["description"] == "private-canary"
    assert calendar.remote["personal"]["location"] == "Keep location"
    assert calendar.remote["personal"]["extendedProperties"]["private"]["cloudtransition"] == "keep-marker"
    with pytest.raises(CalendarError):
        provider.edit(event_payload(), CONFIG)
    assert len(calendar.patches) == 1


@pytest.mark.parametrize("changes", [
    {"attendees": [{"email": "private@example.test"}]}, {"attendeesOmitted": True},
    {"recurringEventId": "series"}, {"recurrence": ["RRULE:FREQ=DAILY"]},
    {"status": "cancelled"}, {"eventType": "focusTime"}, {"locked": True}, {"organizer": {"self": False}},
])
def test_event_edit_rechecks_provider_owned_eligibility(tmp_path, changes):
    calendar = CalendarAPI()
    calendar.remote["personal"] = personal_event(**changes)
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=EditableTasks())
    with pytest.raises(CalendarError):
        provider.edit(event_payload(), CONFIG)
    assert calendar.patches == []


@pytest.mark.parametrize("changes", [
    {"calendar": "reader"}, {"calendar": "writer"}, {"start": "2026-03-08T02:30", "end": "2026-03-08T03:30"},
    {"start": "2026-11-01T01:30", "end": "2026-11-01T02:30"},
    {"start": "2026-11-16", "end": "2026-11-16T15:00"}, {"end": "2026-11-16T13:00"},
    {"description": "forged"}, {"date": "2026-11-16"},
])
def test_event_edit_rejects_shared_forged_and_invalid_dates(tmp_path, changes):
    calendar = CalendarAPI()
    calendar.remote["personal"] = personal_event()
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=EditableTasks())
    with pytest.raises(CalendarError):
        provider.edit(event_payload(**changes), CONFIG)
    assert calendar.patches == []


def test_event_all_day_edit_keeps_exclusive_end(tmp_path):
    calendar = CalendarAPI()
    calendar.remote["personal"] = personal_event(start={"date": "2026-11-16"}, end={"date": "2026-11-17"})
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=EditableTasks())
    provider.edit(event_payload(start="2026-11-18", end="2026-11-20"), CONFIG)
    assert calendar.patches[0][2] == {"summary": "Changed", "start": {"date": "2026-11-18"}, "end": {"date": "2026-11-20"}}
    with pytest.raises(CalendarError):
        provider.edit(event_payload(start="2026-11-18T10:00", end="2026-11-18T11:00", etag='"updated"'), CONFIG)


def test_conditional_update_failure_never_retries_or_leaks_provider_error(tmp_path):
    calendar = CalendarAPI()
    calendar.remote["personal"] = personal_event()
    calendar.patch_error = HttpFailure(412)
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=EditableTasks())
    with pytest.raises(CalendarError, match="Refresh") as error:
        provider.edit(event_payload(), CONFIG)
    assert "private" not in str(error.value) and len(calendar.patches) == 1


def test_service_google_tasks_stale_disabled_and_forged_edit_rejected(source):
    calendar, tasks = CalendarAPI(), EditableTasks()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original", "etag": '"v1"', "status": "needsAction"}]
    provider = bridge.GoogleProvider(source[0] / "provider-runtime", calendar=calendar, tasks=tasks)
    instance = service(source, provider)
    instance.configure({**CONFIG, "calendars": []})
    first = instance.refresh()
    assert first["google_tasks"]["items"][0]["editable"] is True
    before = (instance.runtime / "policy.json").read_bytes()
    with pytest.raises(CalendarError):
        instance.edit(task_payload(id="forged"))
    assert instance.edit(task_payload()) == {"ok": True}
    assert (instance.runtime / "policy.json").read_bytes() == before
    with pytest.raises(CalendarError):
        instance.edit(task_payload())
    instance.refresh()
    tasks.read_error = HttpFailure(503)
    stale = instance.refresh()
    assert stale["google_tasks"]["state"] == "stale"
    assert not stale["google_tasks"]["items"][0]["editable"]
    assert stale["google_tasks"]["items"][0]["stale"]
    assert stale["google_tasks"]["updated"] is not None
    with pytest.raises(CalendarError):
        instance.edit(task_payload(etag='"updated"'))


def test_changed_fields_only_keep_original_title_and_event_seconds(tmp_path):
    tasks, calendar = EditableTasks(), CalendarAPI()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original private title",
                     "etag": '"v1"', "status": "needsAction", "notes": "Keep notes"}]
    calendar.remote["personal"] = personal_event(start={"dateTime": "2026-11-16T10:00:45-05:00"},
                                                end={"dateTime": "2026-11-16T11:00:59-05:00"})
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=tasks)
    task = {"kind": "task", "id": "existing", "calendar": "chosen-list", "etag": '"v1"', "status": "completed"}
    assert provider.edit(task, CONFIG) == {"ok": True}
    assert tasks.patches[0][2] == {"status": "completed"}
    assert tasks.remote[0]["title"] == "Original private title"
    event = {"kind": "event", "id": "personal", "calendar": "owned", "etag": '"v1"', "title": "New title"}
    assert provider.edit(event, CONFIG) == {"ok": True}
    assert calendar.patches[0][2] == {"summary": "New title"}
    assert calendar.remote["personal"]["start"]["dateTime"] == "2026-11-16T10:00:45-05:00"
    assert calendar.remote["personal"]["end"]["dateTime"] == "2026-11-16T11:00:59-05:00"
    for request in ({"kind": "task", "id": "existing", "calendar": "chosen-list", "etag": '"updated"'},
                    {**event, "start": "2026-11-16T12:00"}):
        with pytest.raises(CalendarError):
            provider.edit(request, CONFIG)


def test_event_agenda_editability_and_tasks_assignment_are_conservative(tmp_path):
    calendar, tasks = CalendarAPI(), EditableTasks()
    calendar.rows["owned"] = [personal_event(), personal_event(id="recurring", recurringEventId="series"),
                              personal_event(id="attendees", attendees=[{"email": "private@example.test"}])]
    calendar.rows["reader"] = [personal_event(id="shared")]
    tasks.remote = [{"id": "assigned", "tasklist": "chosen-list", "title": "Assigned", "etag": '"v1"',
                     "status": "needsAction", "assignmentInfo": {"linkToTask": "private-canary"}}]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=calendar, tasks=tasks)
    result = provider.agenda(CONFIG, NOW)
    assert {row["id"]: row["editable"] for row in result["items"]} == {"personal": True, "recurring": False, "attendees": False, "shared": False}
    assert not result["google_tasks"]["items"][0]["editable"]
    assert tasks.options[0]["showAssigned"] is True
    assert "private@example.test" not in json.dumps(result) and "private-canary" not in json.dumps(result)
    with pytest.raises(CalendarError):
        provider.edit(task_payload(id="assigned"), CONFIG)
    assert tasks.patches == []


@pytest.mark.parametrize("status", [401, 403, 429, 500])
def test_edit_provider_errors_are_safe_and_single_attempt(tmp_path, status):
    tasks = EditableTasks()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original", "etag": '"v1"', "status": "needsAction"}]
    tasks.patch_error = HttpFailure(status)
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=CalendarAPI(), tasks=tasks)
    with pytest.raises(CalendarError) as error:
        provider.edit(task_payload(), CONFIG)
    assert "private" not in str(error.value)
    assert len(tasks.patches) == 1 and tasks.remote[0]["title"] == "Original"


def test_task_date_only_edit_and_reopen_preserve_title_and_notes(tmp_path):
    tasks = EditableTasks()
    tasks.remote = [{"id": "existing", "tasklist": "chosen-list", "title": "Original", "etag": '"v1"',
                     "status": "completed", "notes": "Keep source marker"}]
    provider = bridge.GoogleProvider(tmp_path / "private", calendar=CalendarAPI(), tasks=tasks)
    request = {"kind": "task", "id": "existing", "calendar": "chosen-list", "etag": '"v1"',
               "date": "2026-12-01", "status": "needsAction"}
    provider.edit(request, CONFIG)
    assert tasks.patches[0][2] == {"due": "2026-12-01T00:00:00Z", "status": "needsAction"}
    assert tasks.remote[0]["title"] == "Original" and tasks.remote[0]["notes"] == "Keep source marker"


def test_subprocess_edit_error_codes_are_safe_and_not_retried(monkeypatch):
    calls = []
    def process(argv, **options):
        calls.append((argv, options))
        return SimpleNamespace(returncode=0, stdout='{"error":"provider-private-canary","status_code":409}', stderr="private-canary")
    monkeypatch.setattr("core.google_calendar.subprocess.run", process)
    with pytest.raises(bridge.CalendarEditError) as error:
        SubprocessProvider().edit(task_payload(), CONFIG)
    assert error.value.status_code == 409 and "private-canary" not in str(error.value)
    assert len(calls) == 1 and calls[0][0][-1] == "edit"
    assert json.loads(calls[0][1]["input"]) == {"item": task_payload(), "config": CONFIG}


def test_needs_review_lists_both_schedules_and_each_choice_touches_one_record(source):
    """Session 42: keep or publish-as-new settles one record; nothing publishes or deletes on its own."""
    _, path, _, _ = source
    provider = PolicyProvider()
    instance = service(source, provider)
    activate(instance)
    instance.run_once()
    published = len(provider.sent)
    path.write_text(path.read_text().replace("2026-11-16", "2026-11-18"))
    view = instance.snapshot()
    item = next(i for i in view["needs_review"] if i["title"] == "Dated action")
    assert item["old_schedule"] == {"date": "2026-11-16"} and item["new_schedule"] == {"date": "2026-11-18"}
    others = {k: v for k, v in instance._load()["records"].items() if k != item["key"]}

    kept = instance.resolve_review(item["key"], "keep")
    assert not any(i["key"] == item["key"] for i in kept["needs_review"])
    record = instance._load()["records"][item["key"]]
    assert record["status"] == "published" and record["schedule"] == {"date": "2026-11-16"}  # Google left as is
    assert {k: v for k, v in instance._load()["records"].items() if k != item["key"]} == others
    instance.run_once()
    assert len(provider.sent) == published  # keep never publishes

    path.write_text(path.read_text().replace("2026-11-18", "2026-11-20"))
    assert len(provider.sent) == published  # changing the source alone publishes nothing
    instance.resolve_review(item["key"], "publish")
    state = instance._load()
    assert item["key"] not in state["records"] and state["superseded"][-1]["schedule"] == {"date": "2026-11-16"}
    instance.run_once()
    assert len(provider.sent) == published + 1  # the new schedule becomes a new item; the old one stays
    with pytest.raises(CalendarError):
        instance.resolve_review(item["key"], "delete")
