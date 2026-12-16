# Regex semantics: Python `re` vs Rust `regex` and `fancy-regex`

Scope: every `re` use in `second-brain/brain.py` (module functions and compiled-pattern methods). Python side is CPython 3.14.0. Rust side is the `regex` crate (tested with 1.12.3; docs below are 1.13.2) and `fancy-regex` 0.21.0 (docs only). Claims marked **executed** were run in this task against the real engines; the rest come from the linked documentation.

Bottom line: only two patterns need `fancy-regex` (`_DURATION_RE` L358-360 and `tokens` L369). Every other pattern compiles on the `regex` crate. The risky parts of the port are not compilation: they are `$` versus Python `$`, `\w`/`\b`, case folding, replacement templates, and `findall` group semantics.

## 1. Engine assignment

### Patterns the `regex` crate cannot compile

The `regex` crate deliberately omits look-around and backreferences ([regex crate docs, top](https://docs.rs/regex/latest/regex/)): "it lacks several features that are not known how to implement efficiently. This includes, but is not limited to, look-around and backreferences."

| brain.py site | Pattern feature | `regex` | `fancy-regex` |
| --- | --- | --- | --- |
| `_DURATION_RE` L358-360 | `(?<![\w.])` negative lookbehind | **no** | yes |
| `tokens` L369 | `(?<=\d),` lookbehind and `(?=\d{3}\b)` lookahead | **no** | yes |

Nothing else in `brain.py` uses look-around, a backreference inside a pattern, a conditional, an atomic group, or a possessive quantifier. A grep for `(?=`, `(?!`, `(?<=`, `(?<!`, `(?>`, and `\1`-style pattern references finds only L359 and L369 ([`brain.py`](../../brain.py) L359, L369).

### What `fancy-regex` covers

- It supports look-around assertions `(?=exp)`, `(?!exp)`, `(?<=exp)`, `(?<!exp)`, backreferences (`\1`, `\k<name>`), atomic groups, conditionals, subroutines, `\K`, `\G`, and `\Z` ([fancy-regex docs, Syntax](https://docs.rs/fancy-regex/latest/fancy_regex/)).
- Without the `variable-lookbehinds` feature only constant-length lookbehind is supported; that feature is enabled by default ([fancy-regex docs, Features](https://docs.rs/fancy-regex/latest/fancy_regex/)). The lookbehind at L359 is one character wide (`[\w.]`), so it is constant length anyway.
- When a pattern uses no fancy feature, matching is delegated to the `regex` crate and keeps linear runtime. With fancy features it backtracks and can take exponential time ([fancy-regex docs, top](https://docs.rs/fancy-regex/latest/fancy_regex/)).
- Its API returns `Result`: `Regex::new` returns `Result<Regex>`, `is_match` returns `Result<bool>`, `find` returns `Result<Option<Match>>`, and `CaptureMatches` yields `Result<Captures, Error>` ([fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/); [`CaptureMatches`](https://docs.rs/fancy-regex/latest/fancy_regex/struct.CaptureMatches.html)). Every `_DURATION_RE` and `tokens` call site must handle the `Result`, unlike Python.
- Unicode support for `\w`, `\d`, `\s`, and `\b` is a default feature ([fancy-regex docs, Features](https://docs.rs/fancy-regex/latest/fancy_regex/)), so the class-semantics sections below apply inside `fancy-regex` too.

### Patterns that stay on `regex`

All other compiled patterns are `regex`-safe, including the named-group catalogue line `_ENTRY_RE` L638-641, the Markdown link/tick patterns L1585-1586, every `\b`-anchored secret pattern L259-272, the inline `(?i)` at L270, and the escapes `\u2013`/`\u2014` at L359. The `regex` crate supports `(?P<name>...)` named groups, inline flags, `\b`, `\u007F`-style four-digit escapes, and `\x7F` escapes ([regex crate docs, Syntax](https://docs.rs/regex/latest/regex/)). `\u2013` was **executed** and compiles.

## 2. `\w`, `\d`, `\s`, `\b`

### Definitions

Python, for `str` patterns ([Python re docs, Special sequences](https://docs.python.org/3/library/re.html)):

- `\w`: "Matches Unicode word characters; this includes all Unicode alphanumeric characters (as defined by `str.isalnum()`), as well as the underscore (`_`)."
- `\d`: "any Unicode decimal digit (that is, any character in Unicode character category `[Nd]`)."
- `\s`: "Matches Unicode whitespace characters (as defined by `str.isspace()`)."
- `\b`: "the boundary between a `\w` and a `\W` character (or vice versa), or between `\w` and the beginning or end of the string."
- `re.A`/`re.ASCII`: "Make `\w`, `\W`, `\b`, `\B`, `\d`, `\D`, `\s` and `\S` perform ASCII-only matching instead of full Unicode matching" ([Python re docs, Module contents](https://docs.python.org/3/library/re.html)).

`str.isalnum()` is true when any of `isalpha()`, `isdecimal()`, `isdigit()`, or `isnumeric()` is true, and `isalpha()` covers only the Unicode `L` categories ([Python str docs](https://docs.python.org/3/library/stdtypes.html)). That is why combining marks are not Python `\w`.

Rust, Unicode mode on by default ([regex crate docs, Perl character classes and Unicode](https://docs.rs/regex/latest/regex/)):

- `\d` = `\p{Nd}`
- `\s` = `\p{White_Space}`
- `\w` = `\p{Alphabetic} + \p{M} + \d + \p{Pc} + \p{Join_Control}`
- `\b` = "a Unicode word boundary (`\w` on one side and `\W`, `\A`, or `\z` on other)"
- `(?-u:\w)`, `(?-u:\d)`, `(?-u:\s)`, `(?-u:\b)` switch to ASCII definitions ([regex crate docs, Unicode](https://docs.rs/regex/latest/regex/)).

### `\w`: concrete test cases (**executed**)

Single code points, CPython 3.14.0 versus `regex` 1.12.3:

| Character | Category | Python `\w` | Rust `\w` | Reason |
| --- | --- | --- | --- | --- |
| `é` U+00E9 | Ll | yes | yes | Letter in both |
| `e` U+0065 | Ll | yes | yes | Letter in both |
| U+0301 combining acute | Mn | **no** | **yes** | Rust includes `\p{M}`; Python `isalnum()` is false for a mark |
| `İ` U+0130 | Lu | yes | yes | Letter in both |
| `ı` U+0131 | Ll | yes | yes | Letter in both |
| `ß` U+00DF | Ll | yes | yes | Letter in both |
| `ſ` U+017F | Ll | yes | yes | Letter in both |
| `K` U+212A Kelvin | Lu | yes | yes | Letter in both |
| `½` U+00BD | No | **yes** | **no** | Python `isalnum()`→`isnumeric()`; Rust `\w` has no `\p{No}` |
| `²` U+00B2 | No | **yes** | **no** | Same |
| `Ⅻ` U+216B | Nl | yes | yes | Python numeric; Rust `\p{Alphabetic}` includes `Nl` |
| `‿` U+203F undertie | Pc | **no** | **yes** | Python adds only `_`; Rust includes all `\p{Pc}` |
| `_` U+005F | Pc | yes | yes | Both |
| ZWJ U+200D | Cf | **no** | **yes** | Rust `\p{Join_Control}` |
| ZWNJ U+200C | Cf | **no** | **yes** | Rust `\p{Join_Control}` |
| `١` U+0661 Arabic-Indic one | Nd | yes | yes | Both include `Nd` |

For the string `"e\u0301"`, Python `re.findall(r"\w+", s)` returns `["e"]`; Rust `\w+` matches the whole two-code-point word because the mark is a word character (**executed**).

The direction is worth noting: Rust is the engine that includes combining marks, join controls, and non-underscore connector punctuation; Python is the engine that includes `No` numerics such as `½` and `²`.

Practical consequence for `slug()` L418: the pattern `[^\w\s-]` keeps combining marks, ZWJ/ZWNJ, and non-underscore connector punctuation in Rust but strips them in Python. It strips `½`/`²` in Rust but keeps them in Python. If exact parity matters, use an explicit class that mirrors Python `\w`, e.g. `[\p{L}\p{N}_]` (derived from the Python definitions: `L` plus all numeric categories plus `_`), and test the matrix above.

### `\d`

No difference in Unicode mode: both are `Nd` ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)). Both match `١` U+0661 and both reject `²` U+00B2 (**executed**). Both also match non-ASCII digits in `\d{4}` patterns, so do not assume ASCII digits on either side. With ASCII mode both become `[0-9]`.

### `\s`: four characters differ

| Character | Python `\s` | Rust `\s` | Rust `\p{White_Space}` |
| --- | --- | --- | --- |
| U+001C, U+001D, U+001E, U+001F | **yes** | **no** | no |
| U+0085 NEL, U+00A0 NBSP, U+2028 line separator | yes | yes | yes |
| U+180E Mongolian vowel separator | no | no | no |
| space, tab, `\n`, `\r`, `\f`, `\v` | yes | yes | yes |

The tested difference is the four C0 separators: Python `\s` follows `str.isspace()`, which is true for them; Rust `\s` follows the Unicode `White_Space` property, which excludes U+001C-U+001F. The rows above are **executed** on both engines. `\S` is the complement, so Rust `\S` matches U+001C-U+001F while Python `\S` does not. This affects `_URL_RE` L404 (`\S+`), `clean_cell` L245, `_norm` L2012, and every `\s+` normalization.

### `\b`: test cases (**executed**)

| String | Python `\b` positions | Rust `\b` positions | Cause |
| --- | --- | --- | --- |
| `"e\u0301"` | `[0, 1]` | `[0, 3]` | mark is `\W` in Python, `\w` in Rust |
| `"½"` | `[0, 1]` | `[]` | `½` is `\w` in Python only |
| `"\u200d"` (ZWJ) | `[]` | `[0, 3]` | ZWJ is `\w` in Rust only |
| `"‿"` (U+203F) | `[]` | `[0, 3]` | `Pc` is `\w` in Rust only |
| `"a"` | `[0, 1]` | `[0, 1]` | Same |
| `" "` | `[]` | `[]` | Same |

Rust reports UTF-8 byte offsets, so the end position of a multi-byte character is not the same number as Python's string index ([regex crate docs, Unicode](https://docs.rs/regex/latest/regex/): "matches are reported using byte offsets"). Python reports indices into the `str`. This matters when spans are used for slicing or length arithmetic.

Every `\b`-anchored secret pattern (L260-267), `_DN_RE` L272, `_KV_RE` L270, the duration pattern L360, and `_HOW_LONG_RE`/`_DURATION_Q_RE` L361-364 inherits this difference at the edges of non-ASCII text.

### ASCII mode

Python `re.A` gives `[a-zA-Z0-9_]` for `\w`, `[0-9]` for `\d`, `[ \t\n\r\f\v]` for `\s`, and ASCII `\b` ([Python re docs](https://docs.python.org/3/library/re.html)). Rust spells those `(?-u:\w)`, `(?-u:\d)`, `(?-u:\s)`, `(?-u:\b)` ([regex crate docs, Unicode](https://docs.rs/regex/latest/regex/)). `(?-u:\w)` on `é` is false and `(?-u:\b)` on `"e\u0301"` gives `[0, 1]` (**executed**). `brain.py` uses no `re.A`, so this is only relevant if the port adds ASCII mode.

One Rust constraint: `(?-u:\W)` is illegal in a `&str`-based `Regex`, because it could match bytes that are not valid UTF-8. `regex` says so explicitly and directs such patterns to `bytes::Regex` ([regex crate docs, Opt out of Unicode support](https://docs.rs/regex/latest/regex/)). `(?-u:\S)` can match arbitrary non-whitespace bytes too, so check it against the compiler before using it; `brain.py` uses `\S` at L404.

## 3. Case-insensitive matching

Python `re.I` ([Python re docs, Module contents](https://docs.python.org/3/library/re.html)):

- It performs full Unicode matching, e.g. `Ü` matches `ü`, unless `re.A` is set.
- When `[a-z]` or `[A-Z]` is used with `re.I`, it matches the 52 ASCII letters plus four non-ASCII letters: `İ` U+0130, `ı` U+0131, `ſ` U+017F, and `K` U+212A.

Rust `(?i)` uses Unicode-aware **simple** case folding ([regex crate docs, Unicode](https://docs.rs/regex/latest/regex/)). It does not do full folding.

| Pattern | Text | Python `re.I` | Rust `(?i)` |
| --- | --- | --- | --- |
| `[a-z]` | `İ` | yes (docs and executed) | **no** (executed) |
| `[a-z]` | `ı` | yes (docs and executed) | **no** (executed) |
| `[a-z]` | `ſ` | yes (docs and executed) | yes (executed) |
| `[a-z]` | `K` Kelvin | yes (docs and executed) | yes (executed) |
| `i` | `İ` | yes (executed) | **no** (executed) |
| `i` | `ı` | yes (executed) | **no** (executed) |
| `ß` | `ẞ` | yes (executed) | yes (executed) |
| `SS` | `ß` | no (executed) | no (executed) |

The `İ`/`ı` gap is the important one: Python's special range table makes `i` and `[a-z]` match both, while Rust simple folding has no fold from either to `i`. Python's four-letter expansion applies to ranges explicitly, and the executed test shows it also applies to a literal `i`.

Python character classes honour `re.I`; Rust classes honour `(?i)` as well, but with simple folding, so `(?i)[a-z]` is the documented-and-executed Rust row above. `(?i)` is scoped to the rest of the current group and can be turned off with `(?-i)` ([regex crate docs, Grouping and flags](https://docs.rs/regex/latest/regex/)).

`brain.py` passes `re.I` at L115, L132, L145, L147, L360, L361, L364, L969, and L1633, and uses inline `(?i)` at L270. None of those patterns uses a `[a-z]` range, but a literal `i` (or a range containing it) in any of them matches `İ` and `ı` in Python but not in Rust. `ſ` and `K` match `s`/`k` in both engines, so only the Turkish i's are a real difference. Real text containing dotted or dotless i is the trigger.

Python `re.A` restricts `re.I` to ASCII letters ([Python re docs](https://docs.python.org/3/library/re.html)). Rust has no `re.A`; `(?-u)` is the closest switch, but its interaction with case folding is not documented as identical to `re.A`, so cover that with a test before porting any `re.A` pattern.

## 4. Replacement syntax

Python `re.sub` replacement strings ([Python re docs, `re.sub`](https://docs.python.org/3/library/re.html)) process escapes and backreferences:

- `\1`, `\2`: numbered group; `\g<1>`, `\g<name>`, `\g<0>`: explicit group, named group, whole match.
- `\20` means group 20, not group 2 followed by `0`; use `\g<2>0` to disambiguate.
- `\\` is a literal backslash; `\n` is a newline; `$` has no special meaning.
- Unknown escapes of ASCII letters are errors (`\q` raised `PatternError: bad escape \q`; **executed**).
- A callable replacement receives the `Match`; `re.subn` also returns the substitution count.

Rust `Regex::replace_all`/`replacen` replacement strings ([regex crate docs, `Regex::replace`](https://docs.rs/regex/latest/regex/struct.Regex.html)):

- `$1`, `$name`, `${name}`, `$0`: groups; `${1}` braces disambiguate.
- The longest possible name wins: `$1a` is the group named `1a`, not group 1 followed by `a`.
- `$$` is a literal `$`.
- Backslash has no special meaning; `\1` is the two characters `\` and `1`. Only `$` is special.
- `NoExpand("...")` treats the replacement as a literal string.
- A closure receives `&Captures`; `replacen` limits the count; there is no `subn` count return.

**Executed** contrasts:

| Expression | Result |
| --- | --- |
| Python `re.sub("(a)", r"\1\n", "a")` | `"a\n"` (real newline) |
| Rust `replace_all("a", r"$1\n")` | `"a\\n"` (backslash + n) |
| Rust `replace_all("a", r"\1")` | `"\\1"` (literal) |
| Python `re.sub("(a)", r"$\1", "a")` | `"$a"` |
| Rust `replace_all("a", r"$$1")` | `"$1"` |
| Rust `replace_all("a", r"$10")` | `""` (group 10 absent) |
| Rust `replace_all("a", r"${1}0")` | `"a0"` |

Mapping for the sites named in the task:

| brain.py | Python replacement | Rust replacement |
| --- | --- | --- |
| L369 `re.sub(..., "")` | empty | `""` |
| L408, L1018 `re.sub(..., r"\1")` | group 1 | `"$1"` |
| L409, L413, L1319 | `" "` | `" "` |
| L410, L411, L412, L418 | `""` | `""` |
| L419, L610 | `"-"` | `"-"` |
| L1320 `re.sub(..., r"\\\1")` | `\` + group 1 | `r"\$1"` or `r"\${1}"`, or a closure |

For L1320 a closure is the least fragile: `|c: &Captures| format!("\\{}", &c[1])` avoids `$` parsing entirely. For L307-314 and L284 the Python callables become Rust closures: `_KV_RE.replace_all(line, |c: &Captures| { ... })` and `_BACKTICK_RE.replace_all(line, |c: &Captures| ...)`. A Rust closure must return an owned string (`String`), so `return m.group(0)` becomes `c[0].to_string()`.

`sub_count` L296-300 uses `rx.subn(repl, s)`. Rust has no `subn`: count with `rx.find_iter(s).count()` before `replace_all`, or increment a counter inside the replacement closure. `replace_all` returns `Cow<str>`; call `.into_owned()` when a `String` is required.

## 5. Flags, anchors, DOTALL, verbose mode, `match`/`search`

### Inline and compile flags

Python supports the global group `(?aiLmsux)` and the scoped group `(?aiLmsux-imsx:...)`; since Python 3.11 the global form is only allowed at the start of the expression ([Python re docs, Regular expression syntax](https://docs.python.org/3/library/re.html)). Rust supports `(?flags)` scoped to the rest of the current group and `(?flags:exp)` scoped to a group; flags can be cleared with `-` ([regex crate docs, Grouping and flags](https://docs.rs/regex/latest/regex/)).

| Python | Rust `regex` | Note |
| --- | --- | --- |
| `(?i)` / `re.I` | `(?i)` / `RegexBuilder::case_insensitive(true)` | Case folding differs; section 3 |
| `(?m)` / `re.M` | `(?m)` | Both use `\n`; Rust adds `R` for CRLF |
| `(?s)` / `re.S` | `(?s)` | Same |
| `(?x)` / `re.X` | `(?x)` | Whitespace-in-class differs below |
| `(?a)` / `re.A` | `(?-u)` for classes/boundaries | Not a complete equivalent; test case folding |
| `(?u)` / `re.U` | `u` (default on) | Python `u` is a no-op for `str`; Rust `(?-u)` disables Unicode |
| `(?L)` / `re.L` | none | Rust has no locale mode |
| — | `U` | Swap greedy and lazy |
| — | `R` | CRLF mode for `(?m)` |

`brain.py` only uses `re.I` and one leading `(?i)` at L270, so the flag-position difference is latent: a `(?i)` moved into the middle of a pattern would be an error in Python 3.14 but legal and scope-limited in Rust.

### Anchors

Python ([Python re docs, Regular expression syntax](https://docs.python.org/3/library/re.html)):

- `^` matches the start; with `MULTILINE`, also after each newline.
- `$` matches the end "or just before the newline at the end of the string"; with `MULTILINE`, before each newline.
- `\A` only start; `\Z` only end. Python 3.14 added `\z` as the same strict end, and kept `\Z` as an alias ([Python re docs](https://docs.python.org/3/library/re.html)).

Rust ([regex crate docs, Empty matches](https://docs.rs/regex/latest/regex/)):

- `^` start of haystack (or line start with `m`); `$` end of haystack (or line end with `m`).
- `\A` start even with `m`; `\z` end even with `m`.
- There is no `\Z` in the `regex` crate: `Regex::new(r"x\Z")` fails with "unrecognized escape sequence" (**executed**). `fancy-regex` adds `\Z`, which it documents as "anchor to the end of the text before any trailing newlines" ([fancy-regex docs, Syntax](https://docs.rs/fancy-regex/latest/fancy_regex/)).

**Executed**:

| Check | Python | Rust `regex` |
| --- | --- | --- |
| `x$` on `"x\n"` | true | **false** |
| `(?m)x$` on `"x\n"` | true | true |
| `x\Z` on `"x\n"` | false | compile error (`\Z`) |
| `x\z` on `"x\n"` | false | false |
| `(?m)^` positions in `"a\nb"` | `[0, 2]` | `[0, 2]` |
| `(?m)$` positions in `"a\nb"` | `[1, 3]` | `[1, 3]` |

The `$` difference is the single most likely silent behavior change. To reproduce Python `$` exactly, strip a trailing `\n` before matching, or use `(?=\n?\z)` under `fancy-regex`. If the Python code really wants strict end-of-string, use Rust `\z`. Do not substitute `(?m)$`: it also matches before every interior newline.

Rust adds `R` for CRLF: with both `m` and `R`, `^`/`$` recognize `\r\n` as one line terminator ([regex crate docs](https://docs.rs/regex/latest/regex/)). `brain.py` normalizes CRLF to LF in `decode` L745, so `R` is not needed for text that goes through it.

### `re.match` vs `re.search`

- Python `match`/`prefixmatch` matches only at the beginning, even with `MULTILINE` ([Python re docs, `re.prefixmatch`](https://docs.python.org/3/library/re.html)).
- Python `search` scans anywhere.
- Rust `Regex::find`, `captures`, and `is_match` search anywhere by default; the docs describe every search as having an implicit `(?s:.)*?` around the pattern ([regex crate docs, Examples](https://docs.rs/regex/latest/regex/)).
- To reproduce `re.match`, anchor with `\A(?:pattern)`, not `^` when multiline is on: `\A` stays at the haystack start even under `(?m)` (**executed**: `(?m)\Ab` does not match `"a\nb"`). Rust also exposes `find_at`/`captures_at` for a start offset, which maps to Python's `pos` ([regex crate docs, `Regex` methods](https://docs.rs/regex/latest/regex/struct.Regex.html)).

Current Python docs soft-deprecate `match` in favour of `prefixmatch` ([Python re docs](https://docs.python.org/3/library/re.html)); `brain.py` runs on 3.14 where `re.match` still works.

### DOTALL

Python `re.S`/`(?s)` and Rust `(?s)` both make `.` match `\n` ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)). No difference. `brain.py` does not use it.

### Verbose mode

Python `re.X` ignores whitespace "except when in a character class, or when preceded by an unescaped backslash, or within tokens like `*?`, `(?:`" ([Python re docs, `re.VERBOSE`](https://docs.python.org/3/library/re.html)). Rust `(?x)` ignores whitespace everywhere, **including inside character classes**; use `\ ` or `\x20` for a literal space ([regex crate docs, Grouping and flags](https://docs.rs/regex/latest/regex/)). **Executed**: Python `(?x)[a b]` matches `a`, space, `b` in `"a b"`; Rust matches only `a` and `b`. `brain.py` does not use verbose mode.

## 6. `findall` with groups vs `captures_iter`

Python `findall` ([Python re docs, `re.findall`](https://docs.python.org/3/library/re.html)):

- no groups: list of whole matches;
- exactly one group: list of that group;
- multiple groups: list of tuples of groups;
- non-capturing groups do not affect the shape; empty matches are included.

Rust has no `findall`. `find_iter` yields whole matches; `captures_iter` yields a `Captures` per match, and each group is an `Option` ([regex crate docs, `Regex` methods](https://docs.rs/regex/latest/regex/struct.Regex.html)).

`brain.py` L585 uses exactly one group:

```python
paths = re.findall(r"`([^`]+)`", cells[0])
```

Rust equivalent:

```rust
let re = Regex::new(r"`([^`]+)`").unwrap();
let paths: Vec<&str> = re.captures_iter(cells0)
    .filter_map(|c| c.get(1).map(|m| m.as_str()))
    .collect();
```

L370 has no group, so it is `re.find_iter(text).map(|m| m.as_str())`.

A general trap: for an optional group, Python `findall` returns `''` for a non-participating group, while Rust `caps.get(n)` returns `None`. **Executed** Python: `re.findall(r"`([^`]+)`(x)?", "`a` `b`")` returns `[('a', ''), ('b', '')]`. A Rust port must use `unwrap_or("")` if it wants Python's shape. For multiple groups, Rust requires building the tuple manually; there is no automatic tuple return.

`Pattern.finditer` at L1630-1631 maps to `captures_iter` (groups needed) or `find_iter` (whole match only). `fancy_regex::CaptureMatches` yields `Result<Captures>`, so the `_DURATION_RE`/`tokens` port must unwrap or propagate.

## 7. Other `re` APIs used, and `split`/`escape`

Inventory of `brain.py`:

- `re.compile`, `re.sub`, `re.subn` (L298), `re.findall` (L370, L585), `re.search`, `re.match`, and compiled-pattern `.match`, `.search`, `.finditer`, `.sub`, `.subn`.
- `re.Match[str]` annotations at L284 and L307; only `.group(...)` is used on matches (no `groups`, `groupdict`, `span`, or `start`/`end`).
- Not used: `re.split`, `re.escape`, `re.fullmatch`, module-level `re.finditer`.

Rust equivalents:

| Python | Rust |
| --- | --- |
| `re.compile(p)` | `Regex::new(p)` (compile once, e.g. `LazyLock`) |
| `rx.search(s)` | `rx.find(s)` / `rx.captures(s)` / `rx.is_match(s)` |
| `rx.match(s)` | `\A(?:p)` + `find`/`captures` (or an anchored `regex-automata` search) |
| `rx.findall(s)`, no group | `rx.find_iter(s)` |
| `rx.findall(s)`, one group | `rx.captures_iter(s).filter_map(|c| c.get(1))` |
| `rx.findall(s)`, many groups | `captures_iter` + manual tuple |
| `rx.finditer(s)` | `find_iter` / `captures_iter` |
| `rx.sub(repl, s)` | `replace_all`/`replacen`; closure for callable `repl` |
| `rx.subn(repl, s)` | no direct count; count matches separately |
| `rx.split(s)` | `Regex::split` (not used) |
| `re.escape(s)` | `regex::escape` (not used) |
| `m.group(n)` | `caps.get(n)` (or `&caps[n]`) |
| `m.group("name")` | `caps.name("name")` |
| `m.group(0)` | `caps.get(0)` / `&caps[0]` |
| `re.Match[str]` | `regex::Captures<'_>` |

`Regex::split` exists ([regex crate docs, `Regex` methods](https://docs.rs/regex/latest/regex/struct.Regex.html)), but it does not return captured separators the way Python `re.split` does with capturing groups. `fancy_regex::Regex::split` yields `Result<&str>` items ([fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)). Neither is used in `brain.py`.

One lifetime detail from the `regex` docs: `&caps["name"]` borrows from `caps`, while `caps.name("name").unwrap().as_str()` borrows from the haystack, which usually lives longer ([regex crate docs, Named capture groups](https://docs.rs/regex/latest/regex/)). Port functions that return captured slices with `caps.get(n).unwrap().as_str()`.

## Traps

1. **Look-around does not compile on `regex`.** L359 and L369 must go to `fancy-regex` (or be rewritten). Keep `fancy-regex` to those two patterns; everything else stays linear-time on `regex` ([regex crate docs](https://docs.rs/regex/latest/regex/); [fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)).
2. **`fancy-regex` returns `Result` and backtracks.** Handle `Err` at every call, and keep the duration pattern's nested optionals in mind: fancy features can backtrack exponentially ([fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)).
3. **Rust `$` is not Python `$`.** Python `$` matches before a final newline; Rust `$` does not ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)). Strip the trailing newline or use `(?=\n?\z)` (fancy) when parity matters.
4. **`\Z` means different things.** Python `\Z` is strict end; `regex` has only `\z`; `fancy-regex` `\Z` stops before trailing newlines ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/); [fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)). Use `\z` for Python `\Z`.
5. **`re.match` is not `find` and not `^` under `(?m)`.** Anchor with `\A(?:...)`; `\A` stays at the start under multiline ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)).
6. **`\w` and therefore `\b` differ.** Rust includes marks, all `Pc`, and join controls; Python includes `No` numerics like `½` and excludes those. This reaches `slug` L418, the L359 lookbehind, and every `\b` secret pattern ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)).
7. **`\s` differs on U+001C-U+001F.** Python matches them, Rust does not; `\S` is the inverse ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)).
8. **Case-insensitive matching is not equivalent.** Python `re.I` matches `İ` and `ı` with `i`/`[a-z]`; Rust simple folding does not. `ſ` and `K` match in both. No engine does full folding (`SS` does not match `ß`) ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)).
9. **Replacement templates are a different language.** `\1` is literal in Rust; use `$1`. `$` must be `$$`; `$1a` is a group named `1a`; `\n` is not a newline ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs, `Regex::replace`](https://docs.rs/regex/latest/regex/struct.Regex.html)). Prefer closures for L1320.
10. **`subn` has no Rust equivalent.** Count matches separately; `replace_all` returns only `Cow<str>` ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/struct.Regex.html)).
11. **`findall` with one group is not `find_iter`.** Use `captures_iter` + `get(1)`; for optional groups Python yields `''` while Rust yields `None` ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/struct.Regex.html)).
12. **Verbose mode differs inside classes.** Python keeps the space in `[a b]`; Rust ignores it ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)). Use `\x20` or `\ `.
13. **Inline-flag position and scope differ.** Python's global flags must be at the start (3.11+); Rust flags scope to the rest of the group and can be cleared mid-pattern ([Python re docs](https://docs.python.org/3/library/re.html); [regex crate docs](https://docs.rs/regex/latest/regex/)). L270 is at the start, so it is safe.
14. **Rust source escaping is separate from regex escaping.** Use raw strings for patterns: `r"[\u2013]"` works in the regex crate, but a normal Rust string `"\u2013"` is a compile error because Rust wants `\u{2013}` ([regex crate docs, Escape sequences](https://docs.rs/regex/latest/regex/)).
15. **Offsets are bytes in Rust.** Python `Match` indices are string indices; Rust `Match::start/end` are UTF-8 byte offsets ([regex crate docs, Unicode](https://docs.rs/regex/latest/regex/)). Do not compare the numbers across languages; slice `&str` with Rust offsets.
16. **`(?-u:\W)` is illegal for `&str`.** It can match invalid UTF-8; use `bytes::Regex` if ASCII-mode negated classes are needed ([regex crate docs, Opt out of Unicode support](https://docs.rs/regex/latest/regex/)). Check `(?-u:\S)` against the compiler too; L404 uses `\S`.
17. **Named groups port, named backreferences do not.** `(?P<name>...)` works in both; `(?P=name)` is a Python backreference and is not supported by `regex` (it is supported by `fancy-regex`) ([regex crate docs](https://docs.rs/regex/latest/regex/); [fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)). `brain.py` uses only the named-group form (L638-641).
18. **Backreferences, conditionals, and atomic groups need `fancy-regex`.** `regex` has none of them; `brain.py` currently uses none outside look-around, but do not add them to `regex`-only patterns during the port ([regex crate docs](https://docs.rs/regex/latest/regex/); [fancy-regex docs](https://docs.rs/fancy-regex/latest/fancy_regex/)).

### Test basis

- Python rows: CPython 3.14.0, `re` module, run in this session.
- Rust rows: `regex` 1.12.3 in a throwaway Cargo project, run in this session; docs cited are 1.13.2.
- `fancy-regex`: 0.21.0 documentation only; no fancy pattern was executed.
- No file other than this document was changed in the workspace.
