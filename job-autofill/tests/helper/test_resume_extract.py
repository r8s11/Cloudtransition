"""Picked-resume extraction and its gap-fill into the profile import."""
import json
import os
import tempfile
import unittest
import zipfile
import zlib
from io import BytesIO
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'helper'))

import resume_extract  # noqa: E402
import store as store_mod  # noqa: E402


def pdf_bytes(lines):
    """A minimal text PDF: one flate stream, one BT/ET block, Td between lines."""
    ops = ['BT']
    for i, line in enumerate(lines):
        esc = line.replace('\\', r'\\').replace('(', r'\(').replace(')', r'\)')
        if i:
            ops.append('0 -14 Td')
        ops.append('(%s) Tj' % esc)
    ops.append('ET')
    stream = zlib.compress('\n'.join(ops).encode('latin-1'))
    return (b'%%PDF-1.4\n1 0 obj\n<< /Length %d /Filter /FlateDecode >>\nstream\n' % len(stream)
            + stream + b'\nendstream\nendobj\ntrailer\n<< >>\n%%EOF')


def docx_bytes(paras):
    body = ''.join(
        '<w:p><w:pPr><w:pStyle w:val="%s"/></w:pPr><w:r><w:t>%s</w:t></w:r></w:p>' % (style, text)
        for style, text in paras)
    buf = BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        z.writestr('word/document.xml',
                   '<?xml version="1.0"?><w:document xmlns:w="x"><w:body>%s</w:body></w:document>' % body)
    return buf.getvalue()


class ExtractTest(unittest.TestCase):
    def test_pdf_contact_block_becomes_name_and_contact_line(self):
        md = resume_extract.extract('r.pdf', pdf_bytes([
            'Jordan Avery', 'New York, NY | jordan.avery@example.test | (212) 555-0100',
            'linkedin.com/in/jordan-avery-test', 'Summary', 'IT support professional.']))
        self.assertIsNotNone(md)
        self.assertTrue(md.startswith('# Jordan Avery\n'))
        fields, _, missing = __import__('profile_import').parse(md)
        self.assertEqual(fields['email'], 'jordan.avery@example.test')
        self.assertEqual(fields['city'], 'New York')
        self.assertEqual(fields['state'], 'NY')
        self.assertNotIn('email', missing)

    def test_pdf_without_contact_detail_is_rejected(self):
        self.assertIsNone(resume_extract.extract('r.pdf', pdf_bytes(['Scanned Image', 'no text here'])))

    def test_docx_headings_and_contact(self):
        md = resume_extract.extract('r.docx', docx_bytes([
            ('Title', 'Jordan Avery'),
            ('Normal', 'Brooklyn, NY | jordan.avery@example.test'),
            ('Heading1', 'Experience'),
            ('Normal', 'Help desk technician.')]))
        self.assertIsNotNone(md)
        self.assertIn('\n# Experience', md)

    def test_markdown_passes_through_and_plain_text_synthesizes(self):
        md = '# Name\n\nx@y.com\n'
        self.assertEqual(resume_extract.extract('r.md', md.encode()), md)
        out = resume_extract.extract('r.txt', b'Jordan Avery\nx@y.com\n')
        self.assertTrue(out.startswith('# Jordan Avery\n'))

    def test_corrupt_bytes_never_raise(self):
        self.assertIsNone(resume_extract.extract('r.pdf', b'not a pdf at all'))
        self.assertIsNone(resume_extract.extract('r.docx', b'PK\x03\x04garbage'))
        self.assertIsNone(resume_extract.extract('r.exe', b'MZ'))


class GapFillTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = os.path.join(self.tmp.name, 'home')
        self.root = os.path.join(self.tmp.name, 'root')
        os.makedirs(self.root)
        self.store = store_mod.Store(self.home, root=self.root, env={})
        self.store.save_config({'resume_markdown': 'master.md'})

    def tearDown(self):
        self.tmp.cleanup()

    def _pick(self, name, data):
        path = self.store.save_upload(name, data)
        self.store.save_config({'resume_pdf': str(path)})
        return path

    def test_picked_resume_fills_only_gaps_and_clears_missing_source_error(self):
        with open(os.path.join(self.root, 'master.md'), 'w') as f:
            f.write('# Jordan Avery\n\nNew York, NY | (212) 555-0100\n')
        self._pick('r.pdf', pdf_bytes(['Jordan Avery', 'jordan.avery@example.test | linkedin.com/in/jordan-avery-test']))
        p = self.store.profile()
        self.assertEqual(p['imported']['email'], 'jordan.avery@example.test')
        self.assertEqual(p['imported']['city'], 'New York')  # master wins over the pick
        self.assertNotIn('email', p['missing'])
        self.assertIn('r.pdf', p['source'])
        os.unlink(os.path.join(self.root, 'master.md'))
        p = self.store.profile()
        self.assertIsNone(p['error'])  # the pick covers the missing markdown
        self.assertEqual(p['imported']['email'], 'jordan.avery@example.test')

    def test_repo_resume_pdf_is_not_a_value_source(self):
        with open(os.path.join(self.root, 'master.md'), 'w') as f:
            f.write('# Jordan Avery\n\nNew York, NY\n')
        pdf = os.path.join(self.root, 'r.pdf')
        with open(pdf, 'wb') as f:
            f.write(pdf_bytes(['Jordan Avery', 'other@example.test']))
        self.store.save_config({'resume_pdf': 'r.pdf'})
        p = self.store.profile()
        self.assertEqual(p['imported']['email'], '')
        self.assertNotIn('r.pdf', p['source'])

    def test_unextractable_pick_keeps_master_error(self):
        self._pick('r.pdf', b'garbage')
        p = self.store.profile()
        self.assertEqual(p['error'], 'master.md not found')
        self.assertNotIn('r.pdf', p['source'])


if __name__ == '__main__':
    unittest.main()
