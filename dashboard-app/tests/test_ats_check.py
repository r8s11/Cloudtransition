from pathlib import Path
import sys

import pymupdf
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from core.ats_check import check


@pytest.fixture
def resume(tmp_path):
    path = tmp_path / 'cv.pdf'
    with pymupdf.open() as doc:
        page = doc.new_page()
        page.insert_text((50, 50), 'Applicant\napplicant@example.org\nProfessional Summary\nTechnical Skills\nOkta\nProfessional Experience\nManaged identity.')
        doc.save(path)
    return path


def test_clean_pdf(resume):
    assert check(resume, ['Okta']) == {'issues': [], 'present': ['Okta'], 'missing': []}


def test_missing_keyword(resume):
    result = check(resume, ['Okta', 'SCIM'])
    assert result['present'] == ['Okta'] and result['missing'] == ['SCIM'] and result['issues']


def test_image_without_text(tmp_path):
    path = tmp_path / 'scan.pdf'
    with pymupdf.open() as doc:
        page = doc.new_page()
        page.insert_image(page.rect, stream=b'P6\n1 1\n255\n\xff\xff\xff')
        doc.save(path)
    assert 'PDF has no readable text layer.' in check(path, [])['issues']


def test_parallel_text_and_missing_contact(tmp_path):
    path = tmp_path / 'columns.pdf'
    with pymupdf.open() as doc:
        page = doc.new_page()
        page.insert_text((30, 50), 'Experience\nFirst role\nSecond role')
        page.insert_text((320, 50), 'Skills\nPython\nLinux')
        doc.save(path)
    issues = ' '.join(check(path, [])['issues'])
    assert 'columns' in issues and 'contact' in issues
