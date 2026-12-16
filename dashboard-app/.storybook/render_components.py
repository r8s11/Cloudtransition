"""Render shared dashboard macros without loading FastAPI or workspace data."""

import json
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape

root = Path(__file__).resolve().parents[1]
env = Environment(
    loader=FileSystemLoader(root / "templates"),
    autoescape=select_autoescape(),
    undefined=StrictUndefined,
)
components = env.get_template("_macros.html").module
task = {"text": "Review the weekly plan", "realm": "example", "line": 1}

print(json.dumps({
    "taskOpen": str(components.task_check(dict(task, done=False))),
    "taskDone": str(components.task_check(dict(task, done=True))),
    "readout": str(components.readout([
        ("Queued", "3", None),
        ("In progress", "1", None),
        ("Complete", "8", None),
    ], "Review queue")),
    "metrics": str(components.metric_table([
        {"category": "Planning", "goal": "Review the weekly plan", "metric": "1 review per week"},
        {"category": "Delivery", "goal": "Close priority tasks", "metric": "3 tasks per week"},
    ])),
}))
