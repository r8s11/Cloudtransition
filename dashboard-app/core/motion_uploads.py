"""Private, bounded reference uploads for Motion Director attempts.

Stages approved media into a server-owned attempt directory. Enforces
supported media types, a per-file size cap, and blocks path traversal and
symlink escapes. Nothing leaves the workspace.
"""

from __future__ import annotations

import re
import uuid
from pathlib import Path

from core import config
from core.motion_store import _attempt_path, _safe_id

_UPLOAD_NAME = re.compile(r"^[A-Za-z0-9._-]+$")
_MAX_BYTES = 8 * 1024 * 1024  # 8 MiB per reference

# Magic bytes -> media type. Bounded to common image references.
# WebP is "RIFF" + <size> + "WEBP" at offset 8.
_MAGIC = (
    (b"\x89PNG\r\n\x1a\n", "image/png", (".png",)),
    (b"\xff\xd8\xff", "image/jpeg", (".jpg", ".jpeg")),
    (b"GIF87a", "image/gif", (".gif",)),
    (b"GIF89a", "image/gif", (".gif",)),
    (b"RIFF", "image/webp", (".webp",)),
)


class UploadRejected(ValueError):
    """The upload failed a file check; the message names why."""


def _media_type(data: bytes) -> str:
    for magic, kind, _extensions in _MAGIC:
        if data.startswith(magic):
            if kind == "image/webp" and len(data) < 12:
                break
            if kind == "image/webp" and data[8:12] != b"WEBP":
                break
            return kind
    raise UploadRejected("Unsupported media type")


def _allowed_extensions(media_type: str) -> tuple[str, ...]:
    for _magic, kind, extensions in _MAGIC:
        if kind == media_type:
            return extensions
    return ()


def _safe_name(filename: object) -> str:
    if not isinstance(filename, str) or not filename:
        raise UploadRejected("Reference must have a filename")
    name = Path(filename).name
    if name != filename or name in (".", ".."):
        raise UploadRejected("Reference name must not contain a path")
    if not _UPLOAD_NAME.fullmatch(name):
        raise UploadRejected("Reference name is not allowed")
    return name


def stage_upload(production_id: str, attempt_id: str, filename: object, data: object) -> dict:
    """Stage one reference into the attempt's private uploads folder.

    Returns ``{"id", "name", "size", "media_type", "path"}``. Raises
    ``UploadRejected`` on any policy violation. Nothing is written outside
    the workspace.
    """
    _safe_id(production_id, "production id")
    _safe_id(attempt_id, "attempt id")

    attempt_path = _attempt_path(production_id, attempt_id)
    attempt_dir = attempt_path.parent
    if not attempt_dir.is_dir():
        raise UploadRejected("Attempt does not exist")

    if not isinstance(data, (bytes, bytearray)):
        raise UploadRejected("Reference must be uploaded as bytes")
    data = bytes(data)
    if len(data) == 0:
        raise UploadRejected("Reference is empty")
    if len(data) > _MAX_BYTES:
        raise UploadRejected(f"Reference is larger than {_MAX_BYTES} bytes")

    name = _safe_name(filename)
    media_type = _media_type(data)
    if Path(name).suffix.lower() not in _allowed_extensions(media_type):
        raise UploadRejected("Reference extension does not match its media type")

    upload_id = uuid.uuid4().hex
    base = attempt_dir.resolve()
    target = base / "uploads" / upload_id / name
    if base not in target.parents and target != base:
        raise UploadRejected("Reference escapes the attempt directory")
    # Block symlinks anywhere in the ancestry we are about to write under.
    component = target.parent
    seen = set()
    while component != base and component not in seen:
        seen.add(component)
        if component.is_symlink():
            raise UploadRejected("Symlink references are not allowed")
        component = component.parent

    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(target.name + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(target)

    return {
        "id": upload_id,
        "name": name,
        "size": len(data),
        "media_type": media_type,
        "path": str(target.relative_to(config.WORKSPACE.resolve())),
    }
