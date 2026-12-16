# Unicode, filesystem/locking and CLI parity: Python `brain.py` → Rust

Scope: the three parity areas that are not pure JSON or regex work. Python side is
`second-brain/brain.py`; Rust side is the crate set in ADR-004 (`clap`,
`unicode-normalization`, `fs2`, `tempfile`) targeting macOS (ADR-005), so Unix
semantics are the contract.

Versions used below:

| Side | Version | Unicode data |
| --- | --- | --- |
| Python docs (fetched) | 3.15.2 | UCD 17.0.0 ([`unicodedata` docs](https://docs.python.org/3/library/unicodedata.html)) |
| Python on this machine | 3.14.0 | UCD 16.0.0 (`unicodedata.unidata_version`) |
| Rust std on this machine | 1.97.1 | 17.0.0 (`char::UNICODE_VERSION`) |
| `unicode-normalization` | 0.1.26 | 18.0.0 ([source](https://docs.rs/crate/unicode-normalization/0.1.26/source/src/tables.rs)) |
| `clap` (tested) | 4.6.10 | — |
| `fs2` docs | 0.4.3 | — |

## Traps

### 1. Unicode in `make_slug`

`make_slug` (`brain.py` L1827-1830) applies three operations in a fixed order:

```python
s = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode("ascii").lower()
s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:48].strip("-")
return s or "memory"
```

The Rust port needs the same three steps, in the same order. Each has a
counterpart, but none is a single one-to-one API call.

#### 1.1 What is actually equivalent

- **NFKD.** Python's `normalize("NFKD", s)` applies compatibility decomposition
  ([`unicodedata.normalize` docs](https://docs.python.org/3/library/unicodedata.html#unicodedata.normalize)).
  The crate's `s.nfkd()` returns "Unicode Normalization Form KD (compatibility
  decomposition)" and implements "Unicode Standard Annex #15"
  ([`UnicodeNormalization::nfkd`](https://docs.rs/unicode-normalization/latest/unicode_normalization/trait.UnicodeNormalization.html#method.nfkd),
  [crate docs](https://docs.rs/unicode-normalization/latest/unicode_normalization/)).
  Same standard, same algorithm; the **data version can differ** (see 1.2).
- **`encode("ascii", "ignore")`.** Python's `ignore` error handler means
  "Ignore the malformed data and continue without further notice"
  ([codecs error handlers](https://docs.python.org/3/library/codecs.html#error-handlers));
  for encoding, every character the `ascii` codec cannot represent is dropped.
  Rust equivalent: keep only `char::is_ascii()` characters
  ([`char::is_ascii`](https://doc.rust-lang.org/std/primitive.char.html#method.is_ascii)).
  Do **not** use `String::from_utf8_lossy` or `char::REPLACEMENT_CHARACTER`:
  Python drops, it does not substitute.
- **`.lower()`.** Python returns "all the cased characters converted to
  lowercase" ([`str.lower` docs](https://docs.python.org/3/library/stdtypes.html#str.lower)).
  Rust's `str::to_lowercase` is also full Unicode lowercase and explicitly may
  expand one character into several ("Since some characters can expand into
  multiple characters when changing the case, this function returns a `String`")
  ([`str::to_lowercase`](https://doc.rust-lang.org/std/primitive.str.html#method.to_lowercase)).
  Both implement the Unicode default mapping, not locale tailoring: Rust
  "does not handle locale-specific casing, like Turkish and Azeri I/ı/İ/i", and
  Python's `lower` takes no locale either.
- **Context matters for sigma.** `str::to_lowercase` "fully handles the
  context-dependent casing of Greek sigma", while `char::to_lowercase` "always
  uses the first form" ([`char::to_lowercase`](https://doc.rust-lang.org/std/primitive.char.html#method.to_lowercase)).
  Port the string-level method, not `chars().flat_map(char::to_lowercase)`, if
  the lowercasing is ever moved before the ASCII filter.
- **After the ASCII filter, lowercase is trivial.** Only U+0000..=U+007F remain,
  so `to_lowercase()` and `to_ascii_lowercase()` agree
  ([`str::to_ascii_lowercase`](https://doc.rust-lang.org/std/primitive.str.html#method.to_ascii_lowercase)).
  The Unicode-aware lower only matters if the order is wrong.

#### 1.2 The Unicode version is not the same

This is the answer to "same Unicode version?": **no, not in general, and the
Python runtime, Rust std and the normalization crate can all disagree.**

- Python 3.15 docs: UCD 17.0.0 ([`unicodedata` docs](https://docs.python.org/3/library/unicodedata.html)).
- Python 3.14 on this machine: 16.0.0 (`unicodedata.unidata_version`).
- Rust std 1.97.1: 17.0.0 (`char::UNICODE_VERSION`; documented as "The version
  of Unicode that the Unicode parts of `char` and `str` methods are based on",
  [`char::UNICODE_VERSION`](https://doc.rust-lang.org/std/primitive.char.html#associatedconstant.UNICODE_VERSION)).
- `unicode-normalization` 0.1.26: 18.0.0 (`UNICODE_VERSION = (18, 0, 0)`,
  [tables.rs](https://docs.rs/crate/unicode-normalization/0.1.26/source/src/tables.rs)).

Consequence: NFKD output can differ for code points whose Unicode data changed
between those versions. Do not assume the Python and Rust normalization results
are bit-identical for an arbitrary title. Keep a corpus of titles with
compatibility characters and compare both implementations; the concrete cases
below happened to agree even across 16.0.0 vs 18.0.0, but that is evidence for
those cases, not a guarantee.

#### 1.3 Concrete test strings (executed)

Plain lowercase first. Values are written as code points so combining marks are
visible.

| Input | Python `str.lower()` | Rust `str::to_lowercase()` |
| --- | --- | --- |
| `İstanbul` | `i` + U+0307 + `stanbul` | same |
| `straße` | `straße` | same |
| `ﬁle` | `ﬁle` (ligature unchanged) | same |
| `ǅ` | `ǆ` | same |
| `K` (U+212A KELVIN SIGN) | `k` | same |
| `①` | `①` | same |
| `e` + U+0301 | `e` + U+0301 | same |
| `ΟΣ` | `ος` (final sigma) | same |
| `ẞ` | `ß` | same |

Both sides implement full lowercase and both can change length: `İstanbul` is
8 code points, `"İstanbul".lower()` is 9 (`i`, U+0307, then `stanbul`). Rust's
`'İ'.to_lowercase()` is `i\u{307}`, documented in the
[`char::to_lowercase` example](https://doc.rust-lang.org/std/primitive.char.html#method.to_lowercase).

The full `make_slug` pipeline (NFKD → drop non-ASCII → lower):

| Input | Python | Rust `nfkd().filter(is_ascii).collect().to_lowercase()` |
| --- | --- | --- |
| `İstanbul` | `istanbul` | `istanbul` |
| `straße` | `strae` | `strae` |
| `ﬁle` | `file` | `file` |
| `ǅ` | `dz` | `dz` |
| `K` (Kelvin) | `k` | `k` |
| `①` | `1` | `1` |
| `Café` | `cafe` | `cafe` |
| `Cafe` + U+0301 | `cafe` | `cafe` |
| `e` + U+0301 | `e` | `e` |
| `ẞ` | empty | empty |
| `Σ` | empty | empty |
| `ΟΣ` | empty | empty |

Why `ǅ` becomes `dz`: NFKD recursively decomposes U+01C5 to `D`, `z`, U+030C;
the ASCII filter keeps `Dz`; lower gives `dz`.

#### 1.4 Order is the real trap

Lowercasing before dropping non-ASCII is **not** equivalent, and neither is
filtering before NFKD:

| Input | Correct: NFKD → ASCII → lower | Wrong: lower → ASCII | Wrong: ASCII → NFKD → lower |
| --- | --- | --- | --- |
| `İstanbul` | `istanbul` | `istanbul` | `stanbul` |
| `straße` | `strae` | `strae` | `strae` |
| `ﬁle` | `file` | `le` | `le` |
| `ǅ` | `dz` | empty | empty |
| `K` (Kelvin) | `k` | `k` | empty |
| `①` | `1` | empty | empty |
| `Café` | `cafe` | `caf` | `caf` |
| `e` + U+0301 | `e` | `e` | `e` |

`lower → ASCII` loses the ASCII letter inside a compatibility expansion
(`ﬁle` → `le`, `ǅ` → empty, `①` → empty). `ASCII → NFKD` loses the source
character before it can expand (`İstanbul` → `stanbul`, Kelvin `K` → empty).

#### 1.5 Rust shape

```rust
fn make_slug(title: &str) -> String {
    // 1. NFKD, same UAX #15 algorithm as Python (data version may differ).
    let decomposed: String = title.nfkd().collect();
    // 2. Equivalent of encode("ascii", "ignore").decode("ascii"): drop, never replace.
    let ascii: String = decomposed.chars().filter(|c| c.is_ascii()).collect();
    // 3. Lowercase after filtering. Only ASCII remains, so this is exact.
    let lowered = ascii.to_lowercase(); // == ascii.to_ascii_lowercase() here
    let slug = regex::Regex::new(r"[^a-z0-9]+")
        .unwrap()
        .replace_all(&lowered, "-");
    let slug: String = slug.trim_matches('-').chars().take(48).collect();
    let slug = slug.trim_matches('-');
    if slug.is_empty() { "memory".to_owned() } else { slug.to_owned() }
}
```

Notes on the last line: Python slices `[:48]` on a string that is already
ASCII-only, so a byte slice is safe. If the order is ever changed to keep
non-ASCII, use `chars().take(48)`; `String::truncate(48)` panics when 48 is not a
UTF-8 boundary ([`String::truncate`](https://doc.rust-lang.org/std/string/struct.String.html#method.truncate)).

Rust `String` is always valid UTF-8 ([`str` docs](https://doc.rust-lang.org/std/primitive.str.html)),
while Python `str` can carry lone surrogates, for example from undecodable
filename bytes ([`os` docs on `surrogateescape`](https://docs.python.org/3/library/os.html#filesystem-encoding)).
That is a separate boundary issue, covered in 2.2.16.

---

### 2. Filesystem and locking

#### 2.1 Mapping

| `brain.py` | Rust |
| --- | --- |
| `fcntl.flock(fd, LOCK_EX \| LOCK_NB)` retry loop, L1049-1062 | `fs2::FileExt::try_lock_exclusive` in a loop |
| `os.open(path, O_CREAT \| O_RDWR, 0o644)`, L1051 | `OpenOptions::new().read(true).write(true).create(true).mode(0o644)` |
| `tempfile.mkstemp(dir=parent, prefix=".brain-", suffix=".tmp")`, L1089 | `tempfile::Builder::new().prefix(".brain-").suffix(".tmp").tempfile_in(parent)` |
| `fh.write(text); fh.flush(); os.fsync(fd)`, L1091-1094 | `write_all(text.as_bytes())` then `File::sync_all` |
| `os.chmod(tmp, 0o644)`, L1095 | `set_permissions(Permissions::from_mode(0o644))` |
| `os.replace(tmp, path)`, L1096 | `std::fs::rename(tmp, path)` (or `NamedTempFile::persist`) |
| directory `os.fsync`, errors suppressed, L1101-1106 | `File::open(parent)` + `sync_all`, result ignored |
| stray scan on `.brain-*` / `*.tmp`, L1109-1115 | same prefix/suffix constants in `Path::file_name` checks |

#### 2.2 Traps

**2.2.1 `lock_exclusive` blocks; `brain.py` never blocks past its timeout.**
`brain.py` uses `LOCK_NB` and retries every 20 ms until a monotonic deadline
(L1049-1062); the default is 10 s (L88) or `BRAIN_LOCK_TIMEOUT` (L1042-1044).
`fs2::FileExt::lock_exclusive` "block[s] if the file is currently locked"
([fs2 `FileExt` docs](https://docs.rs/fs2/latest/fs2/trait.FileExt.html)).
Use `try_lock_exclusive` plus `std::thread::sleep(Duration::from_millis(20))`
and `Instant`; on timeout return the same `BrainError` shape: code 4, error
`locked`, message `another brain.py writer holds the lock; retry shortly`
(`brain.py` L1060-1061, `EXIT_LOCKED = 4` at L96).

**2.2.2 Do not retry every error as contention.** Python's `except OSError`
around `flock` (L1057) is broad. `fs2::lock_contended_error()` is the error a
try-lock returns when contended ([fs2 docs](https://docs.rs/fs2/latest/fs2/fn.lock_contended_error.html));
match `ErrorKind::WouldBlock` (or that raw OS error) and propagate anything else.
Note the published `try_lock_exclusive` doc says "shared usage" by copy-paste
error; the implementation and tests are exclusive
([fs2 `unix.rs`](https://docs.rs/crate/fs2/0.4.3/source/src/unix.rs)).

**2.2.3 Locks are per open file description on Unix.** `fs2` implements Unix
locking by calling `libc::flock` directly
([fs2 `unix.rs`](https://docs.rs/crate/fs2/0.4.3/source/src/unix.rs)), and
`flock` locks belong to the open file description, not the process. `fs2`'s own
Unix tests show the consequences: a `duplicate()`d descriptor shares the lock
(`lock_duplicate`), while a separately `open()`ed `File` on the same path
contends with it even inside the same process (`lock_replace`). Practical rules:

- Open `.lock` once per process and keep that `File`.
- Do not create a second `WriterLock` in the same process expecting it to be
  reentrant; it will spin until timeout.
- Do not replace `flock` with `fcntl` record locks (`lockf`). They are a
  different API and a different lock namespace; while the Python version runs
  (ADR-006 says both coexist), they would not exclude each other. Python exposes
  them as separate functions, `fcntl.flock` and `fcntl.lockf`
  ([`fcntl` docs](https://docs.python.org/3/library/fcntl.html)).

**2.2.4 Never unlink `.lock` in the flock path.** `brain.py` unlinks it only in
the non-POSIX fallback (L1080-1083); the flock path just unlocks and closes
(L1076-1079). Removing a lock file while it is held lets a second process create
a new inode and lock that, breaking mutual exclusion. Let `File` drop (or call
`unlock()`), and leave the file.

**2.2.5 Lock file mode and open flags.**
`brain.py` passes mode `0o644` to `os.open`, and "the current umask value is
first masked out" ([`os.open` docs](https://docs.python.org/3/library/os.html#os.open)).
Rust's `OpenOptionsExt::mode` defaults to `0o666`, also masked by umask
([`OpenOptionsExt::mode` docs](https://doc.rust-lang.org/std/os/unix/fs/trait.OpenOptionsExt.html)).
Set `.mode(0o644)` explicitly or `.lock` gets different bits under a non-default
umask. Keep `read(true).write(true)`: `O_RDWR` means an existing read-only
`.lock` fails even in a writable directory.

**2.2.6 Read-only directory matrix (executed with `brain.WriterLock`).**

| Scenario | Result on this machine |
| --- | --- |
| writable dir, no `.lock` | `.lock` created, locked |
| dir `0555`, no `.lock` | `PermissionError` EACCES on open/create |
| dir `0555`, `.lock` exists `0644` | **locked**: opening an existing file needs no directory write permission |
| writable dir, `.lock` exists `0444` | `PermissionError` EACCES: `O_RDWR` on a read-only file |

So "lock file in a read-only dir" is not automatically an error: it succeeds if
the file already exists and is writable. If creation or opening fails, Rust gets
`io::ErrorKind::PermissionDenied` ("The operation lacked the necessary
privileges to complete", [`ErrorKind` docs](https://doc.rust-lang.org/std/io/enum.ErrorKind.html)).
That must become the same boundary behavior as Python, see 2.2.7.

**2.2.7 Preserve the catch-all boundary.** A `PermissionError` from
`WriterLock.__enter__` is not a `BrainError`. It escapes to `run`'s generic
`except Exception` (L2221-2223), which returns
`{"status": "error", "error": "internal", "message": "PermissionError: ..."}`
with exit code 1. A Rust port that uses `?` into a function that only handles
`BrainError`, or that unwraps, will either panic or exit through Rust's
`Termination` with a debug-formatted error on stderr instead of the JSON
envelope. Have one CLI boundary that converts every error into the JSON envelope
and code 1, like Python. The message text will differ
(`Permission denied (os error 13)` vs the Python repr); keep the `internal`
error code and exit status.

**2.2.8 Temp names are part of the recovery protocol.**
`brain.py` sets `TMP_PREFIX = ".brain-"` and `TMP_SUFFIX = ".tmp"` (L61-62) and
scans for exactly those affixes (L1109-1115); `check` reports leftovers as
`stray_tmp` (L1986-1987) and the next writer deletes them (L1118-1125).
The `tempfile` crate's defaults are prefix `.tmp`, empty suffix, 6 random bytes
([`Builder::prefix`](https://docs.rs/tempfile/latest/tempfile/struct.Builder.html#method.prefix),
[`suffix`](https://docs.rs/tempfile/latest/tempfile/struct.Builder.html#method.suffix),
[`rand_bytes`](https://docs.rs/tempfile/latest/tempfile/struct.Builder.html#method.rand_bytes)).
`NamedTempFile::new_in(dir)` therefore creates files the stray scan can never
find. Always go through `Builder` with both affixes.

**2.2.9 Python's temp path is absolute; `tempfile`'s follows the dir you give
it.** `mkstemp` "returns ... the absolute pathname of that file"
([`tempfile.mkstemp` docs](https://docs.python.org/3/library/tempfile.html#tempfile.mkstemp)).
`NamedTempFile::path()` is just the path under the directory passed to
`tempfile_in`. If `--root` is relative and anything changes the working
directory before `persist`, results differ. Resolve the root (or the parent)
once, up front.

**2.2.10 The final file must be `0644`, not private.**
`mkstemp` creates a file "readable and writable only by the creating user ID"
([`mkstemp` docs](https://docs.python.org/3/library/tempfile.html#tempfile.mkstemp));
`brain.py` then chmods it to `0644` before the rename (L1095). `tempfile`
files are "private by default on all operating systems"
([tempfile crate docs](https://docs.rs/tempfile/latest/tempfile/)),
so `persist` without an explicit `set_permissions` leaves the file private, not
`0644`. Set the mode
on the open file (`Permissions::from_mode(0o644)`,
[`PermissionsExt` docs](https://doc.rust-lang.org/std/os/unix/fs/trait.PermissionsExt.html#method.from_mode))
before persisting. Setting the mode only at creation is not equivalent: creation
modes are masked by umask (see 2.2.5), while chmod sets the bits directly
([`os.chmod` docs](https://docs.python.org/3/library/os.html#os.chmod)).

**2.2.11 `persist` is atomic rename, but it does not fsync.**
`NamedTempFile::persist` will "atomically replace" an existing target, but
"neither the file contents nor the containing directory are synchronized"
([`NamedTempFile::persist` docs](https://docs.rs/tempfile/latest/tempfile/struct.NamedTempFile.html#method.persist)).
`brain.py` fsyncs the file before the rename (L1094) and fsyncs the directory
after (L1101-1106). Do `as_file().sync_all()` before `persist`, then open the
parent directory and `sync_all` after. `File::sync_all` "Attempts to sync all
OS-internal file content and metadata to disk"
([`File::sync_all` docs](https://doc.rust-lang.org/std/fs/struct.File.html#method.sync_all)).

**2.2.12 The fsync/chmod order is a crash-window detail.**
`brain.py` fsyncs the data, then chmods, then renames (L1094-1096). The chmod
metadata is therefore not covered by the file fsync; only the later directory
fsync might persist it. If mode durability after a crash matters, add a second
`sync_all` after `set_permissions` (a deliberate improvement), or copy the
Python order exactly. Document whichever you choose.

**2.2.13 Rename is atomic on POSIX; same-directory temp keeps it on one
filesystem.** `os.replace` is atomic: "If successful, the renaming will be an
atomic operation (this is a POSIX requirement)"
([`os.replace` docs](https://docs.python.org/3/library/os.html#os.replace)).
Rust's `fs::rename` "Renames a file or directory to a new name, replacing the
original file if `to` already exists" and "currently corresponds to the `rename`
function on Unix"; it "will not work if the new name is on a different mount
point" ([`std::fs::rename` docs](https://doc.rust-lang.org/std/fs/fn.rename.html)).
The temp file is created in the target's parent (L1089), so `persist`/`rename`
stays within one filesystem. Rust's docs do not themselves promise atomicity;
the POSIX `rename` guarantee is the basis. Windows is out of scope (ADR-005).

**2.2.14 Directory fsync is best-effort; keep it that way.**
`brain.py` wraps both `os.open` and `os.fsync` in `contextlib.suppress(OSError)`
(L1101-1106). On this macOS/APFS machine a directory fsync succeeds (verified),
but the port must not turn a failure into a command failure. Rust:

```rust
if let Ok(dir) = std::fs::File::open(parent) {
    let _ = dir.sync_all(); // match Python's suppressed OSError
}
```

**2.2.15 Timeout parsing is not the same as Rust float parsing.**
`brain.py` treats an empty env var as absent (`float(env) if env else default`,
L1042-1044). Python's `float` accepts surrounding whitespace, `inf`, `nan` and
underscores ([`float` docs](https://docs.python.org/3/library/functions.html#float)).
Rust `Duration::from_secs_f64` **panics** if the value is negative, non-finite or
overflows ([`Duration::from_secs_f64` docs](https://doc.rust-lang.org/std/time/struct.Duration.html#method.from_secs_f64)).
Validate first, or use `try_from_secs_f64`; use `Instant::checked_add`
([`Instant::checked_add` docs](https://doc.rust-lang.org/std/time/struct.Instant.html#method.checked_add))
instead of `Instant + Duration` when the timeout comes from the environment.

**2.2.16 Non-UTF-8 paths need an explicit policy.**
Python decodes filesystem bytes with the filesystem encoding and
`surrogateescape` ([`os` docs](https://docs.python.org/3/library/os.html#filesystem-encoding)).
Rust `Path`/`OsStr` carry the bytes on Unix, but `to_string_lossy` replaces any
non-UTF-8 sequence with U+FFFD ([`OsStr::to_string_lossy` docs](https://doc.rust-lang.org/std/ffi/struct.OsStr.html#method.to_string_lossy)).
`to_str()` returns `None` ([`OsStr::to_str` docs](https://doc.rust-lang.org/std/ffi/struct.OsStr.html#method.to_str)). Since catalogue paths are written as strings, decide
whether to reject, lossily convert, or encode such names; do not `.unwrap()`.
A lossy conversion changes the path and can no longer round-trip to the file.

**2.2.17 Sort directory scans explicitly.**
`brain.py` sorts each directory's entries (L1113). Rust `read_dir` explicitly
does not promise order: "The order in which read_dir returns entries can change
between calls. If reproducible ordering is required, the entries should be
explicitly sorted" ([`std::fs::read_dir` docs](https://doc.rust-lang.org/std/fs/fn.read_dir.html)).
Collect and sort if the JSON problem list order must match.

**2.2.18 Temp cleanup: suppress unlink errors, and do not `keep()` on failure.**
`brain.py` ignores unlink errors (L1121-1123). `NamedTempFile` deletes on drop;
after a failed `persist`, the returned `PersistError` still owns the file, so
dropping it cleans up. Calling `keep()` there would leave a stray `.brain-*.tmp`
that the next writer deletes, but only if the naming matches (2.2.8).

---

### 3. CLI (argparse → clap)

#### 3.1 Mapping

| `brain.py` | Rust / clap |
| --- | --- |
| top-level `--root` plus `parents=[common]` with `default=SUPPRESS`, L2161-2163 | one `Arg::global(true)`, no `default_value` |
| `add_subparsers(required=True)`, L2164 | `Command::subcommand_required(true)` |
| `_glue_values` rewrites `--body -x` to `--body=-x`, L2187-2198 | port it literally, or `Arg::allow_hyphen_values(true)` / `allow_negative_numbers(true)` |
| `_Parser.error` raises `BrainError(2)`, L2145-2147 | `try_get_matches`, then map the error yourself; do not call `Error::exit` |
| `--supersedes` `action="append"`, L2174 | `ArgAction::Append` + `get_many` |
| `--no-reindex` `store_true`, L2168 | `ArgAction::SetTrue` + `get_flag` |
| `--repeat` / `--baseline-files` `type=int`, L2179-2180 | `value_parser!(i64)` (or string) and keep the range check in `run` |
| `-h/--help` exits 0 on stdout | clap `DisplayHelp`, exit 0 on stdout |

#### 3.2 Traps

**3.2.1 Global `--root` needs `global(true)`.** Without it, `--root` after the
subcommand is `UnknownArgument`. With it, "an argument can be matched to all
child Subcommands", values used in a child are propagated back up, and it
"doesn't matter where the user uses the global argument"
([`Arg::global` docs](https://docs.rs/clap/latest/clap/struct.Arg.html#method.global)).
Verified with clap 4.6.10: `--root A index`, `index --root B`, and
`--root A index --root B` all parse; the last value wins with
`args_override_self(true)`.

**3.2.2 Do not give the clap `--root` a `default_value`.** In argparse the
subparser's `--root` uses `default=argparse.SUPPRESS` precisely so an absent
subcommand option does not overwrite the parent's value
([`SUPPRESS` docs](https://docs.python.org/3/library/argparse.html#default);
argparse warns that with the same `dest`, "the parent's value won't be
retained", [`sub-commands` docs](https://docs.python.org/3/library/argparse.html#subcommands)).
Keep `--root` as `Option<String>`/`Option<PathBuf>` in clap and call
`default_root()` after parsing, exactly as `run` does (L2205).

**3.2.3 Required subcommand maps directly, but the error side differs.**
`subcommand_required(true)` produces `ErrorKind::MissingSubcommand`
([`Command::subcommand_required` docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.subcommand_required),
[`ErrorKind` docs](https://docs.rs/clap/latest/clap/error/enum.ErrorKind.html)).
Python's required subparser error goes through `_Parser.error` and becomes the
JSON envelope with exit 2. Clap's goes to stderr with exit 2. Exit code matches;
stream and text do not.

**3.2.4 Values starting with `-` are the biggest parser difference.**
`argparse` treats a leading `-` as an option, which is why `_glue_values`
rewrites `--body -x` into `--body=-x` (L2187-2198). Clap says plainly: "Not
setting `Arg::allow_hyphen_values(true)` and supplying a value which starts with
a hyphen is an error" ([`Arg::allow_hyphen_values` docs](https://docs.rs/clap/latest/clap/struct.Arg.html#method.allow_hyphen_values)).

Two viable strategies:

1. **Port `_glue_values` exactly** (recommended for parity). Then
   `--body=-x` is parsed as an ordinary value by either parser, and the odd
   `--` cases below stay identical.
2. **Configure clap**: `.allow_hyphen_values(true)` on `--root`, `--title`,
   `--summary`, `--body`, `--questions`, `--supersedes`; and
   `.allow_negative_numbers(true)` on `--repeat`/`--baseline-files`
   ([`allow_negative_numbers` docs](https://docs.rs/clap/latest/clap/struct.Arg.html#method.allow_negative_numbers)).

The strategies are not identical on every input:

- With `allow_hyphen_values`, a known flag following the option is consumed as
  its value: the docs warn "Prior arguments with `allow_hyphen_values(true)` get
  precedence over known flags". `_glue_values` does the same for the listed
  options (`--body --title` becomes `--body=--title`).
- `--root -- index` differs. Python glues to `--root=--` and still treats
  `index` as the subcommand; clap with `allow_hyphen_values` consumes `--` as
  the value but still treats the following `index` as escaped, and errors with
  "unexpected argument 'index'". Porting `_glue_values` avoids this.
- With `infer_long_args(true)` (3.2.8), `--bo -x` succeeds in clap (verified)
  while `_glue_values` only rewrites exact `--body`, so argparse would fail.

**3.2.5 Repeated options and flags.** Argparse: "Multiple arguments may share
the same dest. By default, the value from the last such argument given on the
command line wins" ([argparse docs](https://docs.python.org/3/library/argparse.html#dest)).
Clap 4's `ArgAction::Set` (the default) and `SetTrue` instead raise an
`ArgumentConflict` on a second occurrence "unless `Command::args_override_self(true)`
is set" ([`ArgAction` docs](https://docs.rs/clap/latest/clap/enum.ArgAction.html)).
Set `args_override_self(true)` on the root command; it is "propagated to all
child subcommands"
([`Command::args_override_self` docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.args_override_self)).
Without it `--no-reindex --no-reindex`, `--root A --root B` and
`--repeat 1 --repeat 2` all error in clap but succeed in Python (verified).

**3.2.6 `--supersedes` is the one intentional repeatable.** Use
`ArgAction::Append`; `get_many` "Returns None if the option wasn't present"
([`ArgMatches::get_many` docs](https://docs.rs/clap/latest/clap/struct.ArgMatches.html#method.get_many)),
so `unwrap_or_default()` gives Python's `[]` default (L2174).

**3.2.7 Integer parsing differs.** Python `int` is arbitrary precision and
accepts surrounding whitespace, a sign and underscores
([`int` docs](https://docs.python.org/3/library/functions.html#int)).
`clap::value_parser!(i32)`/`i64` uses Rust `FromStr`, which rejects overflow and
those extras. The range check `1..=20` / `1..=10` lives in `run` (L2216-2217) and
raises a JSON `BrainError`; a clap value-parser failure instead prints a clap
error to stderr (both exit 2, verified: `--repeat x` and
`--repeat 99999999999999999999`). If the JSON envelope must be identical, parse
the value as `String` (or `i64`) and run the range check yourself with the
exact message `--repeat must be 1-20 and --baseline-files 1-10`.

**3.2.8 Long-option abbreviation.** Argparse's `allow_abbrev` defaults to true:
"Allows long options to be abbreviated if the abbreviation is unambiguous"
([argparse docs](https://docs.python.org/3/library/argparse.html#allow-abbrev)).
`--ro A index` works in `brain.py` (verified). Clap does not infer by default;
`Command::infer_long_args(true)` enables "partial matches of long arguments or
their aliases" ([clap docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.infer_long_args)).
Without it `--ro` is `UnknownArgument` with a "similar argument exists" tip
(verified).

**3.2.9 Clap adds a `help` subcommand that argparse does not.** "Normally,
creating a subcommand causes a `help` subcommand to automatically be generated
as well" ([`disable_help_subcommand` docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.disable_help_subcommand)).
`brain.py help` is an invalid choice in Python; in clap it would print help and
exit 0. Call `.disable_help_subcommand(true)` (verified: then `help` is
`InvalidSubcommand`, exit 2).

**3.2.10 `prog` is fixed in Python, runtime-derived in clap.**
`ArgumentParser(prog="brain.py", ...)` (L2160) makes help/usage say
`brain.py` regardless of `argv[0]` ([argparse `prog` docs](https://docs.python.org/3/library/argparse.html#prog)).
Clap uses the runtime binary name unless overridden; set
`.bin_name("brain.py")` ([`bin_name` docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.bin_name)).

**3.2.11 Exit code and stream are not the same contract.**
`argparse.ArgumentParser.error` normally "prints a usage message ... to
`sys.stderr` and terminates ... with a status code of 2"
([argparse docs](https://docs.python.org/3/library/argparse.html#argumentparser-objects)).
`brain.py` overrides it to raise `BrainError(EXIT_INVALID, "invalid_arguments", message)`
(L2145-2147); `run` catches it and `main` prints the JSON envelope to stdout.
So the real behavior is: **JSON on stdout, exit 2, no usage text, empty stderr.**

Clap's `Error::exit` "prints the error and exits": stderr + status 2 for errors,
stdout + status 0 for help/version ([`Error::exit` docs](https://docs.rs/clap/latest/clap/error/struct.Error.html#method.exit),
[`exit_code`](https://docs.rs/clap/latest/clap/error/struct.Error.html#method.exit_code)).
To match `brain.py`:

```rust
match cmd.try_get_matches_from(argv) {
    Ok(m) => run(m),
    Err(e) if matches!(e.kind(),
        clap::error::ErrorKind::DisplayHelp | clap::error::ErrorKind::DisplayVersion) => {
        print!("{e}"); // stdout
        std::process::exit(0);
    }
    Err(e) => {
        // JSON envelope on stdout, code 2, like _Parser.error -> BrainError
        println!("{}", json_error("invalid_arguments", &e.to_string()));
        std::process::exit(2);
    }
}
```

`try_get_matches` is required for this: `get_matches` exits on failure, and even
`try_get_matches` returns `DisplayHelp`/`DisplayVersion` as errors rather than
exiting ([`try_get_matches` docs](https://docs.rs/clap/latest/clap/struct.Command.html#method.try_get_matches)).
ADR-002 only requires the same exit code (2) for usage errors, not the same
text; but the stdout-JSON contract for every command argues for intercepting.
Note that `e.to_string()` includes clap's usage block and `error:` prefix, not
argparse's bare message.

**3.2.12 Help goes to stdout and exits 0 on both sides.** Verified: clap
`--help` and `index --help` return `DisplayHelp`, `exit_code() == 0`,
`use_stderr() == false`; argparse raises `SystemExit(0)` after printing to
stdout. Help *text* differs and will not be byte-identical.

**3.2.13 `--` escape and the positional `question`.**
Argparse documents the pseudo-argument: everything after `--` is positional
([argparse docs](https://docs.python.org/3/library/argparse.html#arguments-containing)).
`query -- -x` works in both (verified). Without `--`, `query -x` errors in both
but with different messages: argparse "the following arguments are required:
question", clap "unexpected argument '-x' found" plus a tip to use `-- -x`
(verified). Clap's docs describe `--` as the way for users to "explicitly escape
ambiguous arguments"
([`Arg::trailing_var_arg` docs](https://docs.rs/clap/latest/clap/struct.Arg.html#method.trailing_var_arg)).

**3.2.14 Negative numbers are special in argparse.** Argparse accepts `-1` as a
value only when it looks like a negative number and no option looks like one
([argparse docs](https://docs.python.org/3/library/argparse.html#arguments-containing)).
`--repeat -5` therefore parses in Python (then fails the range check with JSON
exit 2), while clap without `allow_negative_numbers` reports `UnknownArgument`
for `-5` (verified). Since `_glue_values` does not include `--repeat`, this one
is not covered by glue.

**3.2.15 `argv` can be non-Unicode in Python terms.**
`std::env::args()` "will panic during iteration if any argument to the process
is not valid Unicode"; use `args_os()` ([`std::env::args` docs](https://doc.rust-lang.org/std/env/fn.args.html)).
Python's `sys.argv` is `str`, so undecodable bytes arrive as surrogates
([`os` docs](https://docs.python.org/3/library/os.html#filesystem-encoding)). Clap's
`get_matches` uses `args_os` internally, but a hand-ported `_glue_values` over
`Vec<String>` would reintroduce the panic. Keep glue over `OsString`/`OsStr`
bytes if this matters.

**3.2.16 `--root` resolution is not just `canonicalize`.**
`brain.py` does `Path(ns.root).expanduser().resolve()` (L2205):
`expanduser` expands `~`/`~user`
([`Path.expanduser` docs](https://docs.python.org/3/library/pathlib.html#pathlib.Path.expanduser)),
and `resolve(strict=False)` makes the path absolute, resolves symlinks and
eliminates `..`
([`Path.resolve` docs](https://docs.python.org/3/library/pathlib.html#pathlib.Path.resolve)).

Rust `std::fs::canonicalize` also resolves symlinks and normalizes components,
but it errors if the path does not exist
([`canonicalize` docs](https://doc.rust-lang.org/std/fs/fn.canonicalize.html)).
Python's non-strict `resolve` does not. Also `std::path::absolute` errors on an
empty path ([`absolute` docs](https://doc.rust-lang.org/std/path/fn.absolute.html)),
while `Path("").resolve()` is the current directory in Python. So a nonexistent
`--root` would change from `BrainError` code 2 ("root is not a directory") to an
internal io error, and `--root=` would change from valid cwd to an error.
`~` has no std equivalent either; expand it yourself or with a crate.
Recommended: expand `~`, then canonicalize if the path exists, else lexically
normalize, then run the `is_dir()` check at L2206-2207.

---

### Ranked traps

1. **Unicode order.** Lowercasing or ASCII-filtering before NFKD changes slugs
   (`ﬁle` → `le`, `ǅ` → empty, Kelvin `K` → empty, `İstanbul` → `stanbul`).
   Keep NFKD → drop non-ASCII → lower. [1.4]
2. **Unicode version skew.** Python 16/17, Rust std 17, `unicode-normalization`
   18 on this machine. Test a corpus; don't assume bit equality. [1.2]
3. **Blocking lock.** `fs2::lock_exclusive` ignores `BRAIN_LOCK_TIMEOUT`; use
   `try_lock_exclusive` in the 20 ms retry loop and return code 4 on timeout.
   [2.2.1]
4. **Lock identity.** `flock` is per open file description; a second open in the
   same process deadlocks until timeout, while duplicated fds share. Never
   unlink `.lock` in the flock path, and do not switch to `fcntl` record locks.
   [2.2.3, 2.2.4]
5. **Temp naming.** `tempfile` defaults (`.tmp`, no suffix) are invisible to
   `stray_tmp_files`; set `.brain-` and `.tmp`. [2.2.8]
6. **Temp permissions and durability.** `persist` does not sync and keeps the
   file private; chmod `0644` and `sync_all` first, then sync the directory.
   [2.2.10, 2.2.11, 2.2.12]
7. **Catch-all boundary.** Python turns every unexpected error into JSON
   `internal` + exit 1; Rust must not panic or exit with only an io error.
   [2.2.7]
8. **`--root` placement.** One `Arg::global(true)`, no default value; resolve
   after parsing. [3.2.1, 3.2.2]
9. **Hyphen values.** `_glue_values` vs `allow_hyphen_values` /
   `allow_negative_numbers`; porting glue is the exact option, and avoids the
   `--root -- index` divergence. [3.2.4, 3.2.14]
10. **Repeated args.** Clap errors by default; `args_override_self(true)` gives
    argparse's last-wins (and makes repeated boolean flags idempotent). [3.2.5]
11. **Clap error stream.** `Error::exit` uses stderr; `brain.py` emits JSON on
    stdout. Intercept with `try_get_matches`. [3.2.11]
12. **Clap defaults that argparse lacks.** Auto `help` subcommand, no long-option
    abbreviation, runtime `bin_name`, `i64` overflow. Configure
    `disable_help_subcommand`, `infer_long_args`, `bin_name`, and keep the range
    check in `run`. [3.2.7-3.2.10]
13. **Root resolution.** `expanduser().resolve()` is not `canonicalize()`;
    nonexistent paths and `--root=` differ. [3.2.16]
14. **Non-UTF-8 paths and argv.** Python carries surrogates; Rust `str` cannot.
    Use `Path`/`OsStr`/`args_os` and choose an explicit conversion. [2.2.16,
    3.2.15]

### Test basis

- Python rows: CPython 3.14.0, `unicodedata` UCD 16.0.0, run in this session;
  cited Python docs are 3.15.2 (UCD 17.0.0).
- Rust rows: `rustc` 1.97.1, `unicode-normalization` 0.1.26, `clap` 4.6.10,
  `fs2` 0.4.3; docs cited are the current docs.rs/doc.rust-lang.org pages.
- Executed in this session: the Python and Rust slug tables; the clap argv
  matrix (global root, abbreviation, repeated args, hyphen values, negative
  numbers, overflow, help, `help` subcommand); `brain.WriterLock` against a
  read-only directory and a read-only lock file; directory `fsync` on macOS.
- Documentation only: `tempfile` 3.27.0 behavior (no tempfile code executed).
- No source file other than this document was changed in the workspace.
