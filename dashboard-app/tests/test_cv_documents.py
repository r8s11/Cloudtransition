"""Tailored CV pickup: rendering after a CV Adapter run and the download route."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient  # noqa: E402

import app as module  # noqa: E402
from core import agents, cv_documents  # noqa: E402

REAL_STATE = agents.AGENT_STATE


@pytest.fixture
def state(tmp_path, monkeypatch):
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path)
    (tmp_path / "cv-adapter" / "outputs").mkdir(parents=True)
    return tmp_path


def test_paths_refuse_anything_but_a_job_id():
    for bad in ("", "../etc", "Acme", "a/b", "a" * 81):
        with pytest.raises(ValueError):
            cv_documents.paths(bad)
    assert cv_documents.paths("acme-admin")["pdf"].name == "tailored-acme-admin.pdf"


def test_document_route(state):
    client = TestClient(module.app)
    out = state / "cv-adapter" / "outputs"
    assert client.get("/api/cv/document", params={"job_id": "../x", "format": "pdf"}).status_code == 400
    assert client.get("/api/cv/document", params={"job_id": "acme", "format": "exe"}).status_code == 400
    assert client.get("/api/cv/document", params={"job_id": "acme", "format": "pdf"}).status_code == 404
    (out / "tailored-acme.docx").write_bytes(b"PK\x03\x04docx")
    (out / "tailored-acme.html").write_text("<p>CV</p>")
    r = client.get("/api/cv/document", params={"job_id": "acme", "format": "docx"})
    assert r.status_code == 200 and r.content == b"PK\x03\x04docx"
    assert 'attachment; filename="Roosevelt-Segura-acme.docx"' == r.headers["content-disposition"]
    r = client.get("/api/cv/document", params={"job_id": "acme", "format": "html"})
    assert r.status_code == 200 and "attachment" not in r.headers.get("content-disposition", "")
    assert cv_documents.available("acme") == {"html": True, "pdf": False, "docx": True}


def test_render_reports_missing_inputs(state):
    ok, message = cv_documents.render("acme")
    assert not ok and "tailored-acme.json" in message


def test_render_writes_word_and_html_from_a_real_tailoring(state, monkeypatch):
    real = REAL_STATE / "cv-adapter"
    tailored = sorted((real / "outputs").glob("tailored-*.json"))
    if not tailored or not (real / "outputs" / "base-cv.json").is_file():
        pytest.skip("no real tailored CV to render")
    out = state / "cv-adapter" / "outputs"
    shutil.copytree(real / "scripts", state / "cv-adapter" / "scripts")
    shutil.copy(real / "outputs" / "base-cv.json", out / "base-cv.json")
    (out / "tailored-acme.json").write_text(json.dumps(json.loads(tailored[0].read_text())))
    monkeypatch.setattr(cv_documents, "CHROME", str(state / "no-chrome"))
    ok, message = cv_documents.render("acme")
    assert not ok and "PDF not made" in message
    assert cv_documents.available("acme") == {"html": True, "pdf": False, "docx": True}


def test_render_tolerates_a_tailored_json_missing_skills_order(state, monkeypatch):
    # Regression: some runs emit a base-CV-like shape (no skills_order/job, start/end
    # instead of dates, dict military bullets). The renderer must still make Word/HTML.
    real = REAL_STATE / "cv-adapter"
    if not (real / "outputs" / "base-cv.json").is_file():
        pytest.skip("no real base CV")
    out = state / "cv-adapter" / "outputs"
    shutil.copytree(real / "scripts", state / "cv-adapter" / "scripts")
    shutil.copy(real / "outputs" / "base-cv.json", out / "base-cv.json")
    drifting = {
        "schema_version": "1.0", "kind": "tailored_cv",
        "headline": "IT Support Specialist", "summary": "Hands-on support.",
        "experience": [{"id": "r1", "title": "IT Support", "employer": "Acme", "location": "NY",
                        "start": "Jan 2024", "end": "Present",
                        "bullets": [{"id": "b1", "text": "Resolved tickets."}]}],
        "military_service": {"title": "Specialist", "organization": "Army Reserve", "location": "US",
                             "start": "2010", "end": "2018",
                             "bullets": [{"id": "m1", "text": "Deployed."}]},
    }
    (out / "tailored-acme.json").write_text(json.dumps(drifting))
    monkeypatch.setattr(cv_documents, "CHROME", str(state / "no-chrome"))
    ok, message = cv_documents.render("acme")
    assert cv_documents.available("acme") == {"html": True, "pdf": False, "docx": True}, message
    html = (out / "tailored-acme.html").read_text()
    assert "IT Support Specialist" in html and "Professional Experience" in html and "Jan 2024" in html


# ── Provenance and freshness ───────────────────────────────────
FAKE_RENDERER = """\
import sys
from pathlib import Path
stem = Path(sys.argv[3])
stem.with_suffix(".docx").write_bytes(b"PK-docx:" + Path(sys.argv[1]).read_bytes())
stem.with_suffix(".html").write_text("<p>" + Path(sys.argv[1]).read_text() + "</p>")
"""


@pytest.fixture
def pipeline(state, monkeypatch):
    """A temp workspace: posting reading, base CV, master, a fake renderer and no Chrome."""
    monkeypatch.setattr(agents, "WORKSPACE", state)
    monkeypatch.setattr(cv_documents, "CHROME", str(state / "no-chrome"))
    (state / "resume").mkdir()
    (state / "resume" / "master.md").write_text("# master v1")
    (state / "job-reader" / "outputs").mkdir(parents=True)
    (state / "cv-adapter" / "scripts").mkdir()
    (state / "cv-adapter" / "scripts" / "render_cv.py").write_text(FAKE_RENDERER)
    out = state / "cv-adapter" / "outputs"
    reading = state / "job-reader" / "outputs" / "acme.json"

    def put_reading(run_id):
        reading.write_text(json.dumps({"title": "Admin", "fetched_at": "2026-11-27T10:00:00Z", "provenance": {"run_id": run_id}}))

    def put_base(master_sha=None):
        sha = master_sha or cv_documents._sha(state / "resume" / "master.md")
        (out / "base-cv.json").write_text(json.dumps({"source": {"sha256": sha}}))

    put_reading("read-1")
    put_base()
    return state, put_reading, put_base


def tailor(state, text="tailored v1", run_id="run-1"):
    """What a tailor run does: snapshot at launch, agent writes the tailoring, dashboard renders."""
    launch = cv_documents.capture("acme")
    (state / "cv-adapter" / "outputs" / "tailored-acme.json").write_text(text)
    return cv_documents.render("acme", launch, run_id)


@pytest.mark.parametrize("pages", [1, 2])
def test_tailored_export_reports_one_page_target(pipeline, monkeypatch, pages):
    state, _, _ = pipeline
    script = state / "cv-adapter" / "scripts" / "render_cv.py"
    script.write_text(FAKE_RENDERER + '''
stem.with_suffix(".html").write_text(
    "<h2>Summary</h2><p>Brief.</p><h2>Professional Experience</h2><p>Multiple roles.</p>")
''')
    chrome = state / "chrome"
    chrome.touch()
    run = subprocess.run

    def print_pdf(argv, **kwargs):
        if argv[0] != str(chrome):
            return run(argv, **kwargs)
        target = next(a.split("=", 1)[1] for a in argv if a.startswith("--print-to-pdf="))
        Path(target).write_bytes(b"%PDF-1.4\n" + b"<</Type /Page >>\n" * pages)
        return subprocess.CompletedProcess(argv, 0, "", "")

    monkeypatch.setattr(subprocess, "run", print_pdf)
    monkeypatch.setattr(cv_documents, "CHROME", str(chrome))
    ok, message = tailor(state)
    assert ok and cv_documents.available("acme")["pdf"], message
    if pages == 2:
        assert "2 pages; target is 1. Places to cut: Professional Experience, Summary." in message
    else:
        assert "target is 1" not in message


def test_export_is_current_then_outdated_on_reread_even_with_same_posting(pipeline):
    state, put_reading, _ = pipeline
    assert cv_documents.status("acme")["state"] == "none"
    ok, message = tailor(state)
    assert not ok and "PDF not made" in message and "Unverified" not in message
    current = cv_documents.status("acme")
    assert (current["state"], current["label"], current["reasons"], current["run_id"]) == ("current", "Current", [], "run-1")
    assert current["reading_read_at"] == "2026-11-27T10:00:00Z"
    # Same posting contents, new published run provenance: still a re-read.
    put_reading("read-2")
    stale = cv_documents.status("acme")
    assert stale["state"] == "outdated" and stale["reasons"] == ["The posting was re-read after tailoring."]
    # Old files stay available; manual tailoring is untouched.
    assert cv_documents.available("acme") == {"html": True, "pdf": False, "docx": True}
    # Tailoring again binds the new reading.
    tailor(state, "tailored v2", "run-2")
    assert cv_documents.status("acme")["state"] == "current"


def test_base_cv_and_master_changes_make_exports_outdated(pipeline):
    state, _, put_base = pipeline
    tailor(state)
    (state / "cv-adapter" / "outputs" / "base-cv.json").write_text(json.dumps({"source": {"sha256": cv_documents._sha(state / "resume" / "master.md")}, "x": 1}))
    assert cv_documents.status("acme")["reasons"] == ["The base CV changed after tailoring."]
    put_base()
    assert cv_documents.status("acme")["state"] == "current"  # inputs are byte-identical to the launch snapshot again
    tailor(state, "tailored v2", "run-2")
    assert cv_documents.status("acme")["state"] == "current"
    (state / "resume" / "master.md").write_text("# master v2")
    assert cv_documents.status("acme")["reasons"] == ["The master résumé changed after tailoring."]
    put_base()  # rebuilt base: both inputs changed since the tailoring
    assert set(cv_documents.status("acme")["reasons"]) == {"The base CV changed after tailoring.", "The master résumé changed after tailoring."}


def test_base_cv_behind_master_at_launch_is_never_current(pipeline):
    state, _, put_base = pipeline
    put_base("0" * 64)
    tailor(state)
    assert cv_documents.status("acme")["reasons"] == ["The base CV is behind the master résumé."]


def test_input_changed_during_render_does_not_become_current_after_restore(pipeline):
    state, put_reading, _ = pipeline
    launch = cv_documents.capture("acme")
    put_reading("read-2")
    (state / "cv-adapter" / "outputs" / "tailored-acme.json").write_text("{}")
    cv_documents.render("acme", launch, "run-1")
    assert cv_documents.status("acme")["state"] == "outdated"
    put_reading("read-1")
    assert cv_documents.status("acme")["state"] == "outdated"


def test_legacy_manual_and_unrecorded_exports_are_unverified(pipeline):
    state, _, _ = pipeline
    out = state / "cv-adapter" / "outputs"
    (out / "tailored-acme.docx").write_bytes(b"PK")
    unverified = cv_documents.status("acme")
    assert unverified["state"] == "unverified" and unverified["label"] == "Unverified"
    (out / "Roosevelt-Segura-CAIS-IT-Support-Associate.pdf").write_bytes(b"%PDF")
    assert cv_documents.status("cais-it-support-associate")["state"] == "unverified"
    # A hand-replaced file after a recorded export is no longer the one the record describes.
    tailor(state)
    assert cv_documents.status("acme")["state"] == "current"
    (out / "tailored-acme.docx").write_bytes(b"edited by hand")
    assert cv_documents.status("acme")["state"] == "unverified"


def test_failed_or_unchanged_runs_never_inherit_old_provenance(pipeline):
    state, _, _ = pipeline
    tailor(state)
    # Agent reports a missing file and writes nothing (exit 0): the old JSON is re-rendered, not marked Current.
    ok, message = tailor(state, "tailored v1", "run-2")
    assert "wrote no new tailoring" in message
    assert cv_documents.status("acme")["state"] == "unverified"
    # A rewritten tailoring whose render fails leaves old files, which are flagged, not hidden.
    tailor(state, "tailored v3", "run-3")
    assert cv_documents.status("acme")["state"] == "current"
    (state / "cv-adapter" / "outputs" / "tailored-acme.json").write_text("rewritten, render failed")
    status = cv_documents.status("acme")
    assert status["state"] == "outdated" and "rewritten" in status["reasons"][0]
    assert cv_documents.available("acme")["docx"] is True
    # Render without a launch snapshot is Unverified; so is a launch missing the reading.
    cv_documents.render("acme")
    assert cv_documents.status("acme")["state"] == "unverified"
    (state / "job-reader" / "outputs" / "acme.json").unlink()
    assert "missing at launch" in tailor(state, "tailored v4", "run-4")[1]


def test_status_refuses_bad_ids_and_symlinked_inputs(pipeline):
    state, _, _ = pipeline
    assert cv_documents.status("../x")["state"] == "none"
    assert cv_documents.status("")["state"] == "none"
    (state / "elsewhere.json").write_text("{}")
    (state / "cv-adapter" / "outputs" / "tailored-link.json").symlink_to(state / "elsewhere.json")
    assert cv_documents.capture("link")["tailored_json"] is None


def test_record_lives_outside_the_agent_writable_folder(pipeline):
    state, _, _ = pipeline
    tailor(state)
    assert (state / ".cv-exports" / "acme.json").is_file()
    assert not list((state / "cv-adapter").rglob("*.export*")) and not list((state / "cv-adapter").rglob("acme.json"))
