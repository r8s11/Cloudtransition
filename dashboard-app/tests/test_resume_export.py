import shutil
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import config, resume_export

ROOT = Path(__file__).resolve().parents[2]
VARIANT = (Path(__file__).parent / "fixtures/base_cv/resume/systems-infra/resume-2026-10-systems-infra.md").read_text()


def pdf(pages):
    return f"%PDF-1.4\n1 0 obj <</Type /Pages /Count {pages}>>\n".encode() + b"".join(b"<</Type /Page /Parent 1 0 R>>\n" for _ in range(pages))


def test_pdf_pages_counts_page_objects_only():
    assert resume_export.pdf_pages(pdf(2)) == 2
    assert resume_export.pdf_pages(pdf(3)) == 3


@pytest.fixture
def fake_tools(tmp_path, monkeypatch):
    chrome = tmp_path / "chrome"
    chrome.write_text("")
    monkeypatch.setattr(config, "CHROME_PATH", str(chrome), raising=False)
    calls = []

    def run(argv, **kwargs):
        calls.append(argv)
        if argv[0] == "pandoc":
            out = Path(argv[argv.index("-o") + 1])
            if calls_fail.get("pandoc"):
                return subprocess.CompletedProcess(argv, 1, "", "pandoc: bad markdown")
            out.write_text("docx" if "docx" in argv else
                           '<h2 id="summary">Summary</h2><p>Brief.</p>'
                           '<h2>Experience</h2><p>Multiple roles and accomplishments.</p>'
                           '<h2>Skills &amp; Tools</h2><p>Several tools.</p>')
        else:
            target = next(a for a in argv if a.startswith("--print-to-pdf="))
            Path(target.split("=", 1)[1]).write_bytes(pdf(calls_fail.get("pages", 3)))
        return subprocess.CompletedProcess(argv, 0, "", "")

    calls_fail = {}
    monkeypatch.setattr(resume_export.subprocess, "run", run)
    return calls, calls_fail


def test_export_publishes_both_files_atomically(tmp_path, fake_tools):
    out = tmp_path / "2026-10"
    out.mkdir()
    result = resume_export.export(VARIANT, "resume-2026-10-systems-infra", out)
    assert result == {"ok": True, "docx": str(out / "resume-2026-10-systems-infra.docx"),
                      "pdf": str(out / "resume-2026-10-systems-infra.pdf"), "pages": 3, "error": None}
    assert sorted(p.name for p in out.iterdir()) == ["resume-2026-10-systems-infra.docx", "resume-2026-10-systems-infra.pdf"]


def test_page_check_writes_nothing_and_failures_keep_old_exports(tmp_path, fake_tools):
    calls, fail = fake_tools
    out = tmp_path / "2026-10"
    out.mkdir()
    assert resume_export.export(VARIANT, "x", out, publish=False)["pages"] == 3
    assert list(out.iterdir()) == []
    (out / "x.pdf").write_bytes(b"old")
    fail["pandoc"] = True
    result = resume_export.export(VARIANT, "x", out)
    assert not result["ok"] and "bad markdown" in result["error"]
    assert (out / "x.pdf").read_bytes() == b"old" and sorted(p.name for p in out.iterdir()) == ["x.pdf"]


def test_missing_chrome_is_named(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "CHROME_PATH", str(tmp_path / "missing"), raising=False)
    result = resume_export.export(VARIANT, "x", tmp_path)
    assert not result["ok"] and "Chrome" in result["error"]


@pytest.mark.parametrize("pages", [1, 2])
def test_export_reports_one_page_target(tmp_path, fake_tools, pages):
    _, options = fake_tools
    options["pages"] = pages
    result = resume_export.export(VARIANT, "x", tmp_path)
    assert result["ok"] and result["pages"] == pages
    expected = "2 pages; target is 1. Places to cut: Experience, Skills & Tools." if pages == 2 else None
    assert result.get("notice") == expected


@pytest.mark.skipif(not shutil.which("pandoc") or not Path(resume_export.DEFAULT_CHROME).exists(), reason="pandoc or Chrome missing")
def test_real_pipeline_counts_pages(tmp_path):
    result = resume_export.export(VARIANT, "real", tmp_path)
    assert result["ok"], result["error"]
    assert result["pages"] >= 1 and (tmp_path / "real.docx").stat().st_size > 0
