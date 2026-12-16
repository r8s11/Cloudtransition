"""Local readability checks on the actual downloadable PDF, not its source preview."""
import re
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path

import pymupdf


@lru_cache(maxsize=64)
def _inspect(path, stamp, size):
    lines, issues = [], []
    with pymupdf.open(path) as doc:
        for page in doc:
            words = page.get_text('words', sort=True)
            if not words:
                issues.append('PDF has no readable text layer.')
                continue
            lines.extend(page.get_text().splitlines())
            rows = defaultdict(list)
            for left, top, right, *_ in words:
                rows[round(top / 3)].append((left, right))
            # Repeated aligned gutters separate parallel fields, unlike ordinary word spacing.
            gutters = Counter()
            for row in rows.values():
                row.sort()
                gutters.update({round(b[0] / 12) for a, b in zip(row, row[1:]) if b[0] - a[1] > 28})
            if any(count >= 2 for count in gutters.values()):
                issues.append('Check tables or columns: parallel text may interrupt reading order.')
    return '\n'.join(lines), tuple(dict.fromkeys(issues))


def check(pdf: Path | None, required: list[str] | None) -> dict:
    from core.agents import skill_literal_pattern

    text, issues = '', []
    if pdf is None:
        issues.append('No tailored PDF to check.')
    else:
        try:
            stat = pdf.stat()
            text, problems = _inspect(str(pdf), stat.st_mtime_ns, stat.st_size)
            issues.extend(problems)
        except (OSError, RuntimeError, ValueError):
            issues.append('PDF could not be read.')
    if text:
        headings = {line.strip().casefold().rstrip(':') for line in text.splitlines()}
        for label, variants in [('experience', {'experience', 'work experience', 'professional experience', 'employment history'}),
                                ('skills', {'skills', 'technical skills', 'core skills', 'core competencies'})]:
            if not headings.intersection(variants):
                issues.append(f'No standard {label} heading found.')
        if not re.search(r'[\w.+-]+@[\w.-]+\.\w{2,}|(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}', text):
            issues.append('No readable contact email or phone number.')
    if required is None:
        issues.append('Required keyword evidence unavailable from Job Reader.')
    present, missing = [], []
    flat = ' '.join(text.casefold().split())
    for name in required or []:
        (present if re.search(skill_literal_pattern(name.casefold()), flat) else missing).append(name)
    if missing:
        issues.append('Missing required keywords: ' + ', '.join(missing) + '.')
    return {'issues': issues, 'present': present, 'missing': missing}
