# job-autofill: picked resume gap source and question-keyed learning

> Picked resume feeds profile gaps only; learned answers key on question text, never option labels.

_Saved: 2026-11-24T20:31:22Z_

2026-11-24: helper/resume_extract.py parses PDF/DOCX/md/txt contact text; store._upload_fields gap-fills the import from home/uploads picks (master markdown primary, repo-path PDFs never feed values, corrupt/scanned picks rejected). util.groupLabel(radio, members) skips option labels and climbs to the whole-group wrapper; wrapperLabel prefers the control's own for=id label. This fixed poisoned learned.json entries (option labels 'female'/'no'/'yes' stored as questions, leaking EEO answers past the never-learn filter); six such entries purged from ~/.config/job-autofill/learned.json. Gate: evals U28/U29, 50/50 pass.
