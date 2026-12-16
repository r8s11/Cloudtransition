"""Export one résumé to Word and PDF the way resume/build.sh does, and count PDF pages.

Files are produced in a temporary folder beside the destination and moved into
place only after both succeed, so a failed export never replaces a good one.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import tempfile
from html import unescape
from pathlib import Path

from core import config

DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TIMEOUT = 120
PAGE_RE = re.compile(rb"/Type\s*/Page(?![A-Za-z])")


def pdf_pages(data: bytes) -> int:
    return len(PAGE_RE.findall(data))


def one_page_notice(pages: int, rendered_html: Path) -> str | None:
    if pages != 2:
        return None

    def plain(markup: str) -> str:
        return " ".join(unescape(re.sub(r"<[^>]+>", " ", markup)).split())

    # Both renderers use h2 for sections. Rank by visible text length, not page area.
    sections = re.split(r"<h2\b[^>]*>(.*?)</h2>", rendered_html.read_text(encoding="utf-8"), flags=re.S)
    ranked = sorted(zip(sections[1::2], sections[2::2]), key=lambda section: len(plain(section[1])), reverse=True)
    names = [plain(heading) for heading, body in ranked[:2] if plain(body)]
    return "2 pages; target is 1." + (f" Places to cut: {', '.join(names)}." if names else "")


def _resume_dir() -> Path:
    return config.WORKSPACE / "resume"


def _run(argv: list[str]) -> str | None:
    try:
        proc = subprocess.run(argv, cwd=_resume_dir(), capture_output=True, text=True, timeout=TIMEOUT, check=False)
    except (OSError, subprocess.TimeoutExpired) as exc:
        return f"{Path(argv[0]).name} failed: {exc}"
    return None if proc.returncode == 0 else (proc.stderr or proc.stdout or f"{argv[0]} exited {proc.returncode}").strip()[-400:]


def export(md_text: str, stem: str, out_dir: Path, *, publish: bool = True) -> dict:
    """Render md_text to <stem>.docx and <stem>.pdf in out_dir (publish) or only measure pages."""
    chrome = getattr(config, "CHROME_PATH", None) or DEFAULT_CHROME
    result = {"ok": False, "docx": None, "pdf": None, "pages": None, "error": None}
    if not Path(chrome).exists():
        result["error"] = f"Google Chrome not found at {chrome}; PDF export needs it."
        return result
    resume = _resume_dir()
    tmp = Path(tempfile.mkdtemp(prefix=".export-", dir=out_dir))
    try:
        src, docx, html, pdf = (tmp / f"{stem}{ext}" for ext in (".md", ".docx", ".html", ".pdf"))
        src.write_text(md_text, encoding="utf-8")
        error = (
            _run(["pandoc", str(src), "-f", "gfm", "-t", "docx", "-o", str(docx), f"--reference-doc={resume / 'reference.docx'}"])
            or _run(["pandoc", str(src), "-f", "gfm", "-t", "html5", "-s", "--embed-resources", f"--css={resume / 'print.css'}",
                     f"--lua-filter={resume / 'role-meta.lua'}", "-V", "pagetitle=Roosevelt Segura", "-o", str(html)])
            or _run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", html.as_uri()])
        )
        if error or not pdf.is_file() or not docx.is_file():
            result["error"] = error or "Export produced no file."
            return result
        result["pages"] = pdf_pages(pdf.read_bytes())
        if publish:
            if notice := one_page_notice(result["pages"], html):
                result["notice"] = notice
            for built in (docx, pdf):
                os.replace(built, out_dir / built.name)
            result["docx"], result["pdf"] = str(out_dir / docx.name), str(out_dir / pdf.name)
        result["ok"] = True
        return result
    except OSError as exc:
        result["error"] = f"Export failed: {exc}"
        return result
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
