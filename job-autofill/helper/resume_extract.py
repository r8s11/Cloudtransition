"""Best-effort plain text from a picked resume, as markdown-ish lines for profile_import.

Only the name line and the contact block matter for field gaps, so extracted lines are
synthesized into `# Name` + one separator-joined contact line. Binary formats that yield
no plausible contact detail return None: a scanned or CID-font PDF must not feed garbage.
"""
import html
import re
import zipfile
import zlib
from io import BytesIO

import profile_import

_PHONEISH = re.compile(r'\+?\d[\d\s().\-]{6,}')
_PDF_STRING = re.compile(rb'\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>')
_PDF_BREAK = re.compile(rb"\b(?:Td|TD|T\*)\b|['\"]")
_ESCAPES = {b'n': 10, b'r': 13, b't': 9, b'b': 8, b'f': 12}


def _pdf_string(tok):
    if tok.startswith(b'<'):
        hexed = re.sub(rb'\s', b'', tok[1:-1])
        if len(hexed) % 2:
            hexed += b'0'
        return bytes.fromhex(hexed.decode('ascii')).decode('latin-1')
    body, out, i = tok[1:-1], bytearray(), 0
    while i < len(body):
        c = body[i:i + 1]
        if c != b'\\':
            out += c
            i += 1
            continue
        i += 1
        d = body[i:i + 1]
        if d in _ESCAPES:
            out.append(_ESCAPES[d])
            i += 1
        elif d in (b'(', b')', b'\\'):
            out += d
            i += 1
        elif d and b'0' <= d <= b'7':
            octal = body[i:i + 3]
            take = len(octal) - len(octal.lstrip(b'01234567'))
            out.append(int(octal[:take], 8) & 0xFF)
            i += take
        elif d in (b'\r', b'\n'):
            i += 1
            if d == b'\r' and body[i:i + 1] == b'\n':
                i += 1
        else:
            out += d
            i += 1
    return out.decode('latin-1')


def _pdf_lines(data):
    lines = []
    for stream in re.finditer(rb'stream\r?\n(.*?)endstream', data, re.S):
        raw = stream.group(1)
        try:
            raw = zlib.decompress(raw)
        except zlib.error:
            pass  # uncompressed or another filter; text operators may still be readable
        for block in re.finditer(rb'BT(.*?)ET', raw, re.S):
            buf = []
            for tok in re.finditer(rb'\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|\bTd\b|\bTD\b|\bT\*\b|\'|"',
                                   block.group(1)):
                t = tok.group(0)
                if t[:1] in (b'(', b'<'):
                    buf.append(_pdf_string(t))
                elif buf:
                    lines.append(''.join(buf).strip())
                    buf = []
            if buf:
                lines.append(''.join(buf).strip())
    return [l for l in lines if l]


def _docx_lines(data):
    with zipfile.ZipFile(BytesIO(data)) as z:
        xml = z.read('word/document.xml').decode('utf-8', 'replace')
    lines = []
    for para in re.finditer(r'<w:p[ >].*?</w:p>', xml, re.S):
        chunk = para.group(0)
        text = html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>(.*?)</w:t>', chunk, re.S))).strip()
        if not text:
            continue
        style = re.search(r'<w:pStyle w:val="([^"]+)"', chunk)
        level = style.group(1) if style else ''
        if re.match(r'(Heading1|Title)', level, re.I):
            lines.append('# ' + text)
        elif re.match(r'Heading2', level, re.I):
            lines.append('## ' + text)
        else:
            lines.append(text)
    return lines


def _as_md(lines):
    lines = [l.strip() for l in lines if l.strip()]
    if not lines:
        return None
    if any(l.startswith('#') for l in lines):
        return '\n'.join(lines)
    return '# ' + lines[0] + '\n' + ' | '.join(lines[1:5]) + '\n' + '\n'.join(lines[5:])


def extract(name, data):
    """Markdown-ish text from .pdf/.docx/.md/.txt bytes, or None when unreadable/implausible."""
    ext = str(name).lower().rsplit('.', 1)[-1]
    try:
        if ext in ('md', 'txt'):
            text = data.decode('utf-8', 'replace')
            if re.search(r'^#{1,6} ', text, re.M):
                return text
            lines = text.splitlines()
        elif ext == 'docx':
            lines = _docx_lines(data)
        elif ext == 'pdf':
            lines = _pdf_lines(data)
        else:
            return None
    except Exception:
        return None  # a corrupt picked file must never break the profile
    md = _as_md(lines)
    if md and (profile_import._EMAIL.search(md) or _PHONEISH.search(md)):
        return md
    return None
