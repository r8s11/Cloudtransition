from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import app as module  # noqa: E402
from core.today import command_centre, shortcut_groups  # noqa: E402
from core import config  # noqa: E402
from core.views import build_course_view  # noqa: E402


def test_course_shortcut_is_available_from_today():
    row = next(
        row
        for group in shortcut_groups()
        if group["name"] == "Apps"
        for row in group["rows"]
        if row["label"] == "Pydantic AI course"
    )
    assert (row["href"], row["new_tab"], row["note"]) == (
        "/learn/pydantic-ai/",
        True,
        "8 lessons",
    )
    daily = command_centre(
        {"total_active": 0}, {"today_blocks": [], "inbox_items": []}, 0
    )["daily"]
    daily_course = next(row for row in daily if row["label"] == "Pydantic AI course")
    assert (daily.index(daily_course), daily_course["href"], daily_course["new_tab"]) == (
        2,
        "/learn/pydantic-ai/",
        True,
    )


def test_course_routes_serve_pages_styles_and_reference():
    with TestClient(module.app, follow_redirects=False) as client:
        response = client.get("/learn/pydantic-ai/")
        assert response.status_code == 307
        assert response.headers["location"] == "/learn/pydantic-ai/lessons/0001-first-agent.html"
        lesson = client.get("/learn/pydantic-ai/lessons/0001-first-agent.html")
        stylesheet = client.get("/learn/pydantic-ai/assets/course.css")
        reference = client.get("/learn/pydantic-ai/reference/personal-agents.html")
        assert lesson.status_code == stylesheet.status_code == reference.status_code == 200
        assert "Your First Pydantic AI Agent" in lesson.text
        assert "--paper" in stylesheet.text
        assert "Personal agents" in reference.text


def test_course_documents_are_allowlisted_and_gmail_guide_uses_privacy_route():
    with TestClient(module.app, follow_redirects=False) as client:
        for filename in ("MISSION.md", "RESOURCES.md"):
            assert client.get(f"/learn/pydantic-ai/{filename}").status_code == 200

        guide = client.get("/learn/pydantic-ai/KB-README.md")
        assert guide.status_code == 307
        assert guide.headers["location"] == "/workspace-file/KB-README.md"
        assert client.get("/learn/pydantic-ai/.env").status_code == 404


def test_course_card_reads_lessons_from_their_files(tmp_path):
    (tmp_path / "0002-tools.html").write_text(
        '<title>Lesson 2 — Tools &amp; Deps</title><p class="meta">Time: 10 minutes · Win: x</p>'
    )
    (tmp_path / "0000-python.html").write_text(
        '<title>Lesson 0 — Python</title><p class="meta">Time: 30–45 minutes, in pieces · Win: y</p>'
    )
    (tmp_path / "_motion-fixture.html").write_text("<title>fixture</title>")
    (tmp_path / "0009-draft.html").write_text("<title>Untitled draft</title>")
    lessons = build_course_view(tmp_path)["course_lessons"]
    assert [(lesson["number"], lesson["title"], lesson["time"]) for lesson in lessons] == [
        (0, "Python", "30–45 minutes, in pieces"),
        (2, "Tools & Deps", "10 minutes"),
    ]
    assert lessons[1]["href"] == "/learn/pydantic-ai/lessons/0002-tools.html"


def test_education_tab_lists_the_primer_first():
    numbers = [lesson["number"] for lesson in build_course_view(config.COURSE_LESSONS)["course_lessons"]]
    assert numbers[:2] == [0, 1]
    with TestClient(module.app) as client:
        page = client.get("/").text
    education = page[page.index('id="page-education"'):]
    assert 'href="/learn/pydantic-ai/lessons/0000-python-for-this-course.html"' in education
    assert "Start here" in education
