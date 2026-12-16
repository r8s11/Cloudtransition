# Glossary

Domain terms of the original and their names in the Rust port. Add as units bring new
terms.

| Original term | Meaning | Rust name |
| --- | --- | --- |
| root | workspace directory the brain indexes | `Root` / `PathBuf` |
| catalogue | `second-brain/catalogue.md`, one entry per source | `Catalogue` |
| entry | one catalogue line: path, kind, area, title, summary | `Entry` |
| postings | `second-brain/postings.json`, per-document section metadata | `Postings` |
| section | heading-delimited part of a document | `Section` |
| candidate | file discovered by the scan | `Candidate` |
| router map | agent/skill router documents and their area | `RouterMap` |
| memory | plain-markdown note under `memories/` | `Memory` |
| supersedes | memory id replaced by a newer memory | `supersedes` |
| pointer | linked project path an entry points at | `pointer` |
| stale | index older than the source it would answer from | `Status::Stale` |
| reindex | rebuild the index after drift | `reindex` |
| lock | advisory writer lock on `.lock` | `WriterLock` |
| exit codes | 0 ok, 1 problems, 2 invalid, 3 stale, 4 locked | `ExitCode` |
