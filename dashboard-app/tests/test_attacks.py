"""Browser boundary regressions. File and capture probes use temporary data only."""
import re
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import app
from core import config, workspace_content as wc
from core.tasks import parse_tasks_from_file
from routes.common import templates

client = TestClient(app)  # No lifespan: do not start calendar services.


def assert_headers(response, referrer='same-origin'):
    assert response.headers['x-frame-options'] == 'SAMEORIGIN'
    assert response.headers['x-content-type-options'] == 'nosniff'
    assert response.headers['referrer-policy'] == referrer


@pytest.mark.parametrize('path', [p for p, operations in app.openapi()['paths'].items() if 'post' in operations])
def test_post_without_header_is_rejected_before_dispatch(path):
    url = re.sub(r'\{[^}]+\}', 'fixture', path)
    response = client.post(url, json={})
    assert response.status_code == 403
    assert response.json()['error'] == 'Missing CSRF header'
    assert_headers(response)


def test_reader_refuses_outside_and_private_files(tmp_path, monkeypatch):
    root = tmp_path / 'workspace'
    private = root / 'College Planning' / 'fixture.md'
    private.parent.mkdir(parents=True)
    private.write_text('private fixture text')
    (tmp_path / 'outside.md').write_text('outside fixture text')
    monkeypatch.setattr(config, 'WORKSPACE', root)
    for path, status in [('../outside.md', 400), ('College Planning/fixture.md', 403)]:
        response = client.get('/api/file', params={'path': path})
        assert response.status_code == status and 'fixture text' not in response.text
        assert_headers(response)


def test_capture_renders_script_markup_as_text(tmp_path, monkeypatch):
    target = tmp_path / 'TASKS.md'
    monkeypatch.setattr(config, 'TASKS_FILE', target)
    value = '<script>/* capture fixture */</script>'
    response = client.post('/api/capture', headers={'X-Requested-With': 'XMLHttpRequest'}, json={'text': value})
    assert response.status_code == 200
    assert '- [ ] ' + value in target.read_text().splitlines()
    rows = parse_tasks_from_file(target, 'tasks')
    html = templates.env.get_template('_neon_today.html').render(inbox_items=rows, map_index={})
    assert value not in html and '&lt;script&gt;/* capture fixture */&lt;/script&gt;' in html


def test_workspace_map_is_same_origin_embeddable():
    panel = templates.env.get_template('pages/workspace-map.html').render(map_index={})
    assert 'src="/workspace-map/"' in panel
    viewer = client.get('/workspace-map/')
    assert viewer.status_code == 200 and 'text/html' in viewer.headers['content-type']
    assert_headers(viewer)
    assert_headers(client.get('/absent-test-path'))


def test_workspace_file_keeps_sandbox(tmp_path, monkeypatch):
    target = tmp_path / 'fixture.html'
    target.write_text('<p>fixture</p>')
    monkeypatch.setattr(wc, 'resolve_file', lambda *_: target)
    response = client.get('/workspace-file/fixture.html')
    assert response.status_code == 200
    assert_headers(response, 'no-referrer')
    assert response.headers['content-security-policy'] == 'sandbox; ' + wc.NO_NETWORK_CSP


def test_server_error_has_headers(monkeypatch):
    def unavailable(*args):
        raise RuntimeError('fixture failure')
    monkeypatch.setattr(wc, 'resolve_file', unavailable)
    response = TestClient(app, raise_server_exceptions=False).get('/workspace-file/fixture.html')
    assert response.status_code == 500 and 'fixture failure' not in response.text
    assert_headers(response)
