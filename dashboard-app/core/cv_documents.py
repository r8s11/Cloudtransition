"""Tailored CV files for one job: render Word/HTML/PDF and find them for download.

CV Adapter writes `tailored-<job id>.json` (and `.md`). After a dashboard run,
`render()` turns that JSON plus the base CV into `.docx` and print `.html` with
the agent's own `render_cv.py`, then prints the `.pdf` with headless Chrome.

Provenance: at launch `capture()` hashes the exact posting reading, base CV and
master résumé the tailoring starts from. After a render that wrote new files,
`record()` binds those hashes and the hashes of the files just written to
`<agents>/.cv-exports/<job id>.json` (outside CV Adapter's writable folder, so
the model cannot forge it). `status()` compares that record with the files
being served and the inputs as they are now: Current only when everything
matches; Outdated when an input or the tailoring changed since; Unverified
when no record describes the served files (legacy or hand-made exports).
Freshness does not hide downloads; rerendering replaces the previous export.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

from core.resume_export import one_page_notice, pdf_pages

JOB_ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
FORMATS = ("json", "md", "html", "docx", "pdf")
CHROME = os.environ.get("CHROME_PATH", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
RENDER_TIMEOUT = 120
EXPORT_VERSION = 1
EXPORTS = ("docx", "html", "pdf")  # files a person downloads or previews
LABELS = {"none": "", "current": "Current", "outdated": "Outdated", "unverified": "Unverified"}
# Existing exports predate the dashboard's job-id naming convention.
LEGACY_STEMS = {
    "cais-it-support-associate": "Roosevelt-Segura-CAIS-IT-Support-Associate",
    "city-of-new-york-nyc-dss-desktop-support-specialist": "Roosevelt-Segura-NYC-DSS-Desktop-Support-Specialist",
    "stable-rock-tier-2-support-engineer": "Roosevelt-Segura-Stable-Rock-Tier-2-Support-Engineer",
}


def paths(jid: str) -> dict[str, Path]:
    """`tailored-<jid>.<ext>` under CV Adapter's outputs; ValueError for a bad id."""
    from core import agents

    if not JOB_ID.fullmatch(jid or ""):
        raise ValueError("not a job id")
    outputs = Path(agents.AGENT_STATE) / "cv-adapter" / "outputs"
    return {ext: outputs / f"tailored-{jid}.{ext}" for ext in FORMATS}


def sent_dir() -> Path:
    """Private snapshots of the résumé actually sent; outside the agent-writable outputs."""
    from core import agents

    return Path(agents.AGENT_STATE) / ".cv-exports" / "sent"


def sent_path(jid: str, ext: str) -> Path:
    if not JOB_ID.fullmatch(jid or "") or ext not in ("pdf", "docx"):
        raise ValueError("not a job id or résumé format")
    return sent_dir() / f"sent-{jid}.{ext}"


def exports_for(jid: str) -> list[tuple[str, Path]]:
    """The row's current PDF/Word exports, newest file first; an empty list when none exist."""
    found = []
    for ext in ("pdf", "docx"):
        path = document(jid, ext)
        if path is not None:
            found.append((ext, path))
    return found


def record_sent(jid: str, source: Path) -> Path:
    """Copy one export to the private snapshot; a later export never touches it."""
    target = sent_path(jid, source.suffix.lstrip("."))
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + ".tmp")
    temporary.write_bytes(source.read_bytes())
    os.replace(temporary, target)
    return target


def sent_file(jid: str) -> Path | None:
    """The recorded snapshot for one job id, whatever its format; None when nothing was recorded."""
    if not JOB_ID.fullmatch(jid or ""):
        return None
    for ext in ("pdf", "docx"):
        path = sent_path(jid, ext)
        if path.is_file():
            return path
    return None


def document(jid: str, format: str) -> Path | None:
    """Pick up the new document first; retain the manually exported originals."""
    path = paths(jid)[format]
    candidates = [path]
    if stem := LEGACY_STEMS.get(jid):
        candidates.append(path.with_name(f"{stem}.{format}"))
    return next((p for p in candidates if not p.is_symlink() and p.is_file()), None)


def available(jid: str) -> dict[str, bool]:
    """Which pickup files exist: html (preview), pdf and docx."""
    try:
        return {ext: document(jid, ext) is not None for ext in ("html", "pdf", "docx")}
    except ValueError:
        return {"html": False, "pdf": False, "docx": False}


def _sha(path: Path) -> str | None:
    """SHA-256 of a regular file's bytes; None when missing, a symlink or unreadable."""
    try:
        if path.is_symlink() or not path.is_file():
            return None
        with path.open("rb") as source:
            return hashlib.file_digest(source, "sha256").hexdigest()
    except OSError:
        return None


def _json_snapshot(path: Path) -> tuple[str | None, dict]:
    """Digest and decode the same bytes; ignore symlinks and non-object inputs."""
    try:
        if path.is_symlink() or not path.is_file():
            return None, {}
        raw = path.read_bytes()
        data = json.loads(raw)
    except (OSError, ValueError):
        return None, {}
    return (hashlib.sha256(raw).hexdigest(), data) if isinstance(data, dict) else (None, {})


def _inputs(jid: str) -> dict:
    """Hashes of what a tailoring is built from, as the files are now."""
    from core import agents

    reading = Path(agents.AGENT_STATE) / "job-reader" / "outputs" / f"{jid}.json"
    base = paths(jid)["json"].parent / "base-cv.json"
    master = _sha(Path(agents.WORKSPACE) / "resume" / "master.md")
    base_sha, base_data = _json_snapshot(base)
    reading_sha, reading_data = _json_snapshot(reading)
    source = base_data.get("source")
    provenance = reading_data.get("provenance")
    built_from = source.get("sha256") if isinstance(source, dict) else None
    read_at = reading_data.get("fetched_at")
    run_id = provenance.get("run_id") if isinstance(provenance, dict) else None
    return {
        # Whole file bytes: a re-read changes the published provenance even when the posting text is identical.
        "reading": reading_sha,
        "base_cv": base_sha,
        "master": master,
        "base_built_from_master": built_from,
        "reading_read_at": read_at if isinstance(read_at, str) else None,
        "reading_run_id": run_id if isinstance(run_id, str) else None,
    }


def capture(jid: str) -> dict:
    """Snapshot taken when a tailor run launches: its inputs plus the tailoring JSON already on disk."""
    return {**_inputs(jid), "tailored_json": _sha(paths(jid)["json"])}


def _record_path(jid: str) -> Path:
    from core import agents

    return Path(agents.AGENT_STATE) / ".cv-exports" / f"{jid}.json"


def record(jid: str, launch: dict | None, run_id: str = "") -> str:
    """Bind the files now on disk to the launch snapshot; returns a note when nothing was bound.

    Written only when this run produced a new tailoring JSON (differs from the
    one at launch) and new Word and print files, so older files never inherit
    a newer run's inputs. Any older record is replaced or removed.
    """
    p = paths(jid)
    target = _record_path(jid)
    try:
        target.unlink(missing_ok=True)
    except OSError as exc:
        return f"Export provenance could not be updated ({exc})."
    if not launch:
        return "Exports are marked Unverified: no launch snapshot."
    if not (launch.get("reading") and launch.get("base_cv")):
        return "Exports are marked Unverified: the posting reading or base CV was missing at launch."
    files = {ext: _sha(p[ext]) for ext in FORMATS}
    if not files["json"] or files["json"] == launch.get("tailored_json"):
        return "Exports are marked Unverified: this run wrote no new tailoring."
    if not (files["docx"] and files["html"]):
        return "Exports are marked Unverified: Word and preview files were not made."
    body = {
        "version": EXPORT_VERSION,
        "job_id": jid,
        "run_id": run_id,
        "exported_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "inputs": {k: launch.get(k) for k in ("reading", "base_cv", "master", "reading_read_at", "reading_run_id")},
        "inputs_changed_during_run": any(
            actual != launch.get(key) for key, actual in _inputs(jid).items()
            if key in ("reading", "base_cv", "master")
        ),
        "files": files,
    }
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        temp = target.with_name(f"{target.name}.tmp")
        temp.write_text(json.dumps(body, indent=2), encoding="utf-8")
        temp.replace(target)
    except OSError as exc:
        return f"Exports are marked Unverified: provenance not saved ({exc})."
    return ""


def _load_record(jid: str) -> dict | None:
    try:
        data = json.loads(_record_path(jid).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    ok = isinstance(data, dict) and data.get("version") == EXPORT_VERSION and data.get("job_id") == jid
    return data if ok and isinstance(data.get("inputs"), dict) and isinstance(data.get("files"), dict) else None


def status(jid: str) -> dict:
    """Freshness of the served exports: state none|current|outdated|unverified plus plain reasons."""
    out = {"state": "none", "label": "", "reasons": [], "exported_at": "", "run_id": "", "reading_read_at": ""}

    def done(state: str, *reasons: str) -> dict:
        return {**out, "state": state, "label": LABELS[state], "reasons": list(reasons)}

    try:
        p = paths(jid)
        served = {ext: document(jid, ext) for ext in EXPORTS}
    except ValueError:
        return done("none")
    if not any(served.values()):
        return done("none")
    meta = _load_record(jid)
    if meta is None:
        return done("unverified", "No record of which posting reading and base CV produced these files.")
    if not (meta["inputs"].get("reading") and meta["inputs"].get("base_cv")):
        return done("unverified", "The export record is missing a posting or base CV fingerprint.")
    out.update(
        exported_at=str(meta.get("exported_at") or ""),
        run_id=str(meta.get("run_id") or ""),
        reading_read_at=str((meta["inputs"].get("reading_read_at")) or ""),
    )
    if any(path and path != p[ext] for ext, path in served.items()):
        return done("unverified", "Some files were exported by hand or before provenance tracking.")
    if any(_sha(p[ext]) != meta["files"].get(ext) for ext in EXPORTS):
        return done("unverified", "These files differ from the export the dashboard recorded.")
    now, then, reasons = _inputs(jid), meta["inputs"], []
    if any(_sha(p[ext]) != meta["files"].get(ext) for ext in ("json", "md")):
        reasons.append("The tailoring was rewritten after these files were made.")
    if now["reading"] != then.get("reading"):
        reasons.append("The posting was re-read after tailoring." if now["reading"] else "The posting reading is gone.")
    if now["base_cv"] != then.get("base_cv"):
        reasons.append("The base CV changed after tailoring.")
    if now["master"] != then.get("master"):
        reasons.append("The master résumé changed after tailoring.")
    elif now["master"] and now["base_built_from_master"] and now["base_built_from_master"] != now["master"]:
        reasons.append("The base CV is behind the master résumé.")
    if not reasons and meta.get("inputs_changed_during_run"):
        reasons.append("An input changed while the CV was being made. Re-tailor to verify this export.")
    return done("outdated", *reasons) if reasons else done("current")


def render(jid: str, launch: dict | None = None, run_id: str = "") -> tuple[bool, str]:
    """Write Word, HTML and PDF from the tailored JSON; (ok, what happened).

    `launch` is the run's `capture()`; without it the new files are marked Unverified.
    """
    p = paths(jid)
    root = p["json"].parent.parent
    base, script = root / "outputs" / "base-cv.json", root / "scripts" / "render_cv.py"
    missing = [str(f.name) for f in (p["json"], base, script) if not f.is_file()]
    if missing:
        return False, f"CV documents not made: missing {', '.join(missing)}."
    with TemporaryDirectory(dir=p["json"].parent) as temp:
        stem = Path(temp) / p["json"].stem
        word, page, pdf = (stem.with_suffix(f".{ext}") for ext in ("docx", "html", "pdf"))
        try:
            done = subprocess.run(
                [sys.executable, str(script), str(p["json"]), str(base), str(stem)],
                capture_output=True, text=True, timeout=RENDER_TIMEOUT, check=False,
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            return False, f"CV documents not made: {exc}"
        if done.returncode or not word.is_file() or not page.is_file():
            return False, f"CV documents not made: {(done.stderr or done.stdout).strip()[-300:] or 'renderer failed'}"
        p["pdf"].unlink(missing_ok=True)
        word.replace(p["docx"])
        page.replace(p["html"])
        result = _print_pdf(p, pdf, Path(temp) / "chrome")
    note = record(jid, launch, run_id)
    return result[0], f"{result[1]} {note}".strip()


def _print_pdf(p: dict[str, Path], pdf: Path, profile: Path) -> tuple[bool, str]:
    if not Path(CHROME).is_file():
        return False, f"Word and preview ready; PDF not made because Chrome is missing at {CHROME}."
    try:
        printed = subprocess.run(
            [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
             "--disable-background-networking", "--no-first-run",
             f"--user-data-dir={profile}",
             f"--print-to-pdf={pdf}", p["html"].as_uri()],
            capture_output=True, timeout=RENDER_TIMEOUT, check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        return False, f"Word and preview ready; PDF not made: {exc}"
    if printed.returncode or not pdf.is_file():
        return False, "Word and preview ready; Chrome did not write the PDF."
    notice = one_page_notice(pdf_pages(pdf.read_bytes()), p["html"])
    pdf.replace(p["pdf"])
    message = f"CV documents ready: {p['docx'].name}, {p['pdf'].name}"
    return True, f"{message}. {notice}" if notice else message
