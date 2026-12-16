# JSON serialization equivalence: Python `json` vs Rust `serde_json`

Scope: `second-brain/brain.py` prints `json.dumps(payload, ensure_ascii=False, indent=2) + "\n"` to stdout (`brain.py` L2230) and writes `json.dumps(payload, separators=(",", ":"), ensure_ascii=False)` for `postings.json` (`brain.py` L1188). Python side is CPython `json`; Rust side is `serde_json` (1.0.154 on master at the time of writing).

Bottom line: byte-for-byte equality is possible, but not with `serde_json`'s defaults. The breaking differences are key order, non-finite floats, float notation for small magnitudes, and integer range. Layout and string escaping already match for `indent=2` / compact with `ensure_ascii=False`.

---

## 1. Whitespace and layout

### Python

- With `indent=2`, Python uses `(',', ': ')` as `(item_separator, key_separator)`: `json.dumps` docs, `separators`; `encoder.py` L103-104 and L156-159 ([encoder.py](https://github.com/python/cpython/blob/main/Lib/json/encoder.py#L156-L159)).
- Non-empty list: `[` + newline + indent, items joined by `,` + newline + indent, closing newline + dedent + `]` (`encoder.py` L268-323).
- Non-empty dict: `{` + newline + indent, `"key": value` pairs joined by `,` + newline + indent, closing newline + dedent + `}` (`encoder.py` L327-343, L371-378).
- Empty containers are exactly `[]` and `{}` (`encoder.py` L269-271, L328-330).
- `json.dumps` adds **no** trailing newline (`repr(json.dumps({"a":1}, indent=2))` is `'{\n  "a": 1\n}'`); `brain.py` adds `"\n"` explicitly at L2230.
- Compact form with `separators=(",", ":")` has no spaces at all (`brain.py` L1188; `json.dumps` docs).

### serde_json

- `CompactFormatter` uses the `Formatter` trait defaults: `,` between array items and object members, `:` after a key (`ser.rs` L1842-1851, L1884-1893, L1910-1915).
- `PrettyFormatter` defaults to two spaces (`ser.rs` L1952-1958), writes `\n` or `,\n` before items/keys (`ser.rs` L2000-2007, L2043-2050), `": "` after keys (`ser.rs` L2052-2058), and a newline + dedent before `]`/`}` only when the container has a value (`ser.rs` L1985-1998, L2022-2041). Empty containers are `[]` / `{}`.
- `to_string_pretty` adds no trailing newline (`ser.rs` L2257-2274; observed output ends at `}`).

**Verdict:** layout is identical for `indent=2` and for compact separators, assuming the same key order and value text. The trailing newline is a caller decision, not a serializer difference.

---

## 2. Key order

- Python dicts preserve insertion order; updating a key does not move it ([dict docs](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict)). The `json` module "preserves input and output order by default" and `sort_keys` defaults to `False` ([json docs](https://docs.python.org/3/library/json.html); `encoder.py` L345-348).
- `serde_json::Map` is backed by `BTreeMap` **by default**, so `Value` object keys are emitted in sorted order. Enabling the `preserve_order` Cargo feature switches it to `IndexMap`, which preserves insertion order (`map.rs` L3-4, L28-41; `Cargo.toml` L65).
- A struct with `#[derive(Serialize)]` emits fields in declaration order regardless of `preserve_order`; only `Value`/`Map` is affected.
- Observed: `serde_json::json!({"b": 1, "a": [], "z": {}})` serializes as `{"a":[],"b":1,"z":{}}` with default features.

Consequences for `brain.py`: the payload dict is built by insertion (`payload["status"]`, `payload["elapsed_ms"]`, etc.), so its order is not alphabetical. `postings.json` is `{"version": ..., "docs": ...}` (L1186), which `BTreeMap` would reorder to `docs` before `version`. Inner `docs`/`tf` dicts are explicitly sorted by Python (L1186, L1160-1168), and Python's `sorted` on strings is code-point order, which equals Rust `String`'s UTF-8 byte order, so those inner maps would match either way.

**Fix:** enable `preserve_order` and insert in the same order as Python, or define structs whose field order (including conditionally serialized fields) matches Python's insertion order exactly.

---

## 3. String escaping

### Python, `ensure_ascii=False`

The docs state that only quotation mark, reverse solidus, and U+0000 through U+001F are escaped ([json docs, `ensure_ascii`](https://docs.python.org/3/library/json.html#json.dump)). `encoder.py` implements that:

- `ESCAPE = re.compile(r'[\x00-\x1f\\"\b\f\n\r\t]')` (`encoder.py` L18).
- Short escapes for `\\`, `"`, `\b`, `\f`, `\n`, `\r`, `\t`; every other C0 control becomes `\u00xx` with lowercase hex (`encoder.py` L21-31).
- DEL (U+007F), U+2028/U+2029, non-ASCII, and emoji are **not** escaped when `ensure_ascii=False`. The regex only covers U+0000-U+001F, backslash, and quote. (Python's docs footnote U+2028/U+2029 as permitted raw in JSON strings: [json docs footnote 1](https://docs.python.org/3/library/json.html#id1).)

### serde_json

- The 256-entry `ESCAPE` table marks only U+0000-U+001F, `"` (0x22), and `\` (0x5C); every other byte, including 0x7F and all bytes >= 0x80, is passed through (`ser.rs` L2145-2160 and following rows).
- Short escapes are the same set (`\b \t \n \f \r`, `\"`, `\\`); other C0 controls are written as `\u00xx` with lowercase hex (`ser.rs` L1764-1798).
- The serializer always emits valid UTF-8 (`ser.rs` L2251).

**Verdict:** for valid Unicode strings, escaping is byte-identical: same escaped set, same short escapes, same lowercase `\u00xx`. Neither escapes `/`, DEL, U+2028/U+2029, or non-ASCII.

**Difference:** Python `str` can contain lone surrogates, and the `json` module "accepts and outputs (when present in the original `str`) code points for such sequences" ([json docs, Character Encodings](https://docs.python.org/3/library/json.html#character-encodings)). With `ensure_ascii=False` they are emitted raw, which then fails when UTF-8 encoding to stdout or a file (unless `errors="surrogatepass"`). Rust `str`/`String` is guaranteed valid UTF-8 and cannot represent a lone surrogate ([Rust `str` docs](https://doc.rust-lang.org/std/primitive.str.html)). A surrogate pair stored as two Python code units is likewise not a Rust string. Sanitize or reject such input before serializing.

---

## 4. Float formatting

### Python

- The encoder delegates every finite float to `float.__repr__` (`encoder.py` L236-249).
- `repr` is the shortest decimal string that round-trips; CPython caps the search at 17 significant digits (`pystrtod.c` L803-815).
- Exponential notation is used when the decimal point position `decpt` is `<= -4` or `> 16` (`pystrtod.c` L1109-1116).
- The exponent is formatted with `"%+.02d"`: always a sign, at least two digits (`pystrtod.c` L1218-1221). Examples: `1e-05`, `1e-06`, `1e+16`, `1e+21`, `1e-10`.
- Non-finite values are emitted as `NaN`, `Infinity`, `-Infinity` because `allow_nan` defaults to true (`encoder.py` L242-249; [json docs, Infinite and NaN](https://docs.python.org/3/library/json.html#infinite-and-nan-number-values)).

### serde_json

- Non-finite floats serialize as JSON `null` (`ser.rs` L169-179 for `f64`, L152-165 for `f32`).
- The float formatter depends on the `serde_json` version:
  - **<= 1.0.146:** `ryu` (`serde_json` v1.0.146 `Cargo.toml`).
  - **>= 1.0.147:** `zmij` (`serde_json` v1.0.147 `Cargo.toml`; master `Cargo.toml` L19).
- `ryu`'s pretty formatter uses fixed notation when `kk` (= Python's `decpt`) is in `[-4, 16]`, otherwise `e` notation (`ryu/src/pretty/mod.rs` L85-117). Its exponent writer emits `e` then an optional `-` and the digits with **no `+` and no zero padding** (`ryu/src/pretty/exponent.rs` L1-40): `1e16`, `1e-6`, `1e21`.
- `zmij` uses fixed notation for `dec_exp` in `-5..=15` for `f64` (`zmij/src/lib.rs` L320), where `dec_exp` is the scientific exponent (`decpt - 1`). Its exponent table packs `e+dd` / `e+ddd`, with length 3 for a single digit (`zmij/src/lib.rs` L583-619): `1e+16`, `1e+21`, but `1e-6` (no zero padding). Zero is written as `0.0`/`-0.0` (`zmij/src/lib.rs` L1518-1544).

Both `ryu` and `zmij` produce shortest round-trip digits, same as Python; only the notation around the digits differs.

### Observed examples

Python 3 `json.dumps(v)`; ryu 1.0.23; zmij 1.0.21.

| value | Python | ryu (serde_json <= 1.0.146) | zmij (serde_json >= 1.0.147) |
| --- | --- | --- | --- |
| `0.0` | `0.0` | `0.0` | `0.0` |
| `-0.0` | `-0.0` | `-0.0` | `-0.0` |
| `12.34` | `12.34` | `12.34` | `12.34` |
| `0.0001` | `0.0001` | `0.0001` | `0.0001` |
| `1e-5` | `1e-05` | `0.00001` | `0.00001` |
| `1e-6` | `1e-06` | `1e-6` | `1e-6` |
| `1e-9` | `1e-09` | `1e-9` | `1e-9` |
| `1e-10` | `1e-10` | `1e-10` | `1e-10` |
| `1e15` | `1000000000000000.0` | `1000000000000000.0` | `1000000000000000.0` |
| `1e16` | `1e+16` | `1e16` | `1e+16` |
| `1e21` | `1e+21` | `1e21` | `1e+21` |
| `1.5000000000000002e-5` | `1.5000000000000002e-05` | `0.000015000000000000002` | `0.000015000000000000002` |
| `NaN` | `NaN` | `null` | `null` |
| `Infinity` | `Infinity` | `null` | `null` |

Divergence sets:

- Both ryu and zmij differ from Python on every value in `[1e-5, 1e-4)`: Python uses exponential, they use fixed.
- ryu additionally differs on all positive exponents (`1e16` vs `1e+16`) and on single-digit negative exponents (`1e-6` vs `1e-06`).
- zmij additionally differs only on single-digit negative exponents, i.e. values in `[1e-9, 1e-5)` (for example `1e-6` vs `1e-06`), plus the `[1e-5, 1e-4)` boundary above. So zmij differs on `[1e-9, 1e-4)`.
- Both differ on non-finite values (`null` vs `NaN`/`Infinity`).

### `scores` and `elapsed_ms`

`brain.py` emits `elapsed_ms = round(ms, 2)` (L172-173) and `score = round(score, 3)` (L1728, L1735). Those values are multiples of `0.01` and `0.001`. The smallest nonzero values (`0.01`, `0.001`) are far above `1e-4`, and realistic timings/scores are far below `1e16`, so Python, ryu, and zmij all print them in fixed notation with identical digits. `0.0` and `-0.0` also match. The float-notation trap only bites if an **unrounded** float is emitted, or a value reaches `>= 1e16` or is non-finite.

Separate but related: Python `round` is correctly rounded with ties to even ([Python round docs](https://docs.python.org/3/library/functions.html#round)), while Rust `f64::round` rounds half-way cases away from zero ([Rust `f64::round`](https://doc.rust-lang.org/std/primitive.f64.html#method.round)). Do not port `round(x, 3)` as `(x * 1000.0).round() / 1000.0`; that can differ at ties and from binary scaling error. Also keep the same summation order for BM25 scores, or last-bit differences will appear before rounding.

---

## 5. Integers

- Python integers have unlimited precision ([numeric types docs](https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex)); the JSON encoder prints them with `int.__repr__` (`encoder.py` L298-302, L388-390). `json` imposes no extra numeric range limit ([json docs, Implementation Limitations](https://docs.python.org/3/library/json.html#implementation-limitations)).
- `serde_json::Number` is an enum of `PosInt(u64)`, `NegInt(i64)`, or `Float(f64)` (`number.rs` L28-33). A `Value` cannot hold an integer outside `i64`/`u64`.
- The `Serializer` itself can write `i128`/`u128` when serializing a typed field: `ser.rs` L108-120 and L148-154; the `Formatter` writes them with `itoa` (`ser.rs` L1611, L1666). But `Value::Number` still cannot store them.
- Parsing by default loses precision for out-of-range integers because they become `f64`; the `arbitrary_precision` feature is what makes `JSON -> Number -> JSON` lossless (`Cargo.toml` L76-82).

For `brain.py`, all integers are line numbers, lengths, counts, and byte sizes, far inside `u64`/`i64`, so this is not a practical risk. It becomes one if the port stores a Python arbitrary-precision value (hash, byte count, large id) in `serde_json::Value`.

---

## 6. Other traps

- **`f32` vs `f64`:** Python only has `f64`. A Rust struct with `f32` fields serializes the shortest `f32` string, which often has fewer digits than the `f64` value Python would print. Use `f64` everywhere for score-like values.
- **Bytes:** Python cannot serialize `bytes` at all (`TypeError`). `serde_json` serializes `&[u8]` as an array of numbers by default (`ser.rs` `write_byte_array`, L1801-1815). If a field is bytes, encode it the same way Python does (hex/base64 string), not as a JSON array.
- **Non-string map keys:** Python coerces `int`, `float`, `bool`, and `None` keys to strings (`encoder.py` L349-365). `serde_json`'s `MapKeySerializer` also writes integer/bool keys as quoted strings, but `None` keys error (`key_must_be_a_string`) and non-finite float keys error (`float_key_must_be_finite`) (`ser.rs` L773-793, L795-1015).
- **`ensure_ascii` default:** Python's default is `True`; `brain.py` explicitly passes `False`. A reference implementation that forgets this will escape all non-ASCII and appear different from `serde_json`, which never escapes it.
- **`allow_nan` default:** Python's default emits invalid JSON (`NaN`, `Infinity`); `serde_json` emits `null`. Decide which behavior the port must reproduce.
- **Trailing newline:** only stdout gets one (`brain.py` L2230). `postings.json` has none, and `atomic_write` opens with `encoding="utf-8", newline="\n"` (`brain.py` L1087-1091), so Rust `fs::write` with UTF-8 bytes matches.
- **stdout encoding/newline translation:** Python writes through `sys.stdout` (locale encoding, platform newline translation); Rust writes bytes. On macOS/UTF-8 they agree; on a non-UTF-8 locale or Windows they can differ.
- **`preserve_order` is global:** enabling it changes both parsing and `Value` serialization; it is not per-call. It also pulls in `indexmap` (`Cargo.toml` L65).

---

## Traps

Ranked by likelihood of breaking byte-for-byte equality for this port:

1. **Key order.** `serde_json::Value` uses `BTreeMap` by default and sorts keys; Python emits insertion order. Enable `preserve_order` (or use structs with matching field order). [§2]
2. **`NaN` / `Infinity`.** Python writes `NaN`/`Infinity`; `serde_json` writes `null`. [§4]
3. **Small floats.** Python uses exponential notation below `1e-4`; ryu/zmij use fixed notation down to `1e-5`, and their exponent text differs. With zmij the mismatch is `[1e-9, 1e-4)`; with ryu it is much wider. Use rounded values or a custom `Formatter`. [§4]
4. **`f32` fields.** Rust `f32` prints fewer/different digits than Python's `f64`. Use `f64`. [§6]
5. **Integers outside `i64`/`u64` in `Value`.** Python is arbitrary precision; `serde_json::Number` is not. Use typed `i128`/`u128` fields or `arbitrary_precision`. [§5]
6. **Lone surrogates.** Python can emit them raw with `ensure_ascii=False`; Rust strings cannot contain them. [§3]
7. **Trailing newline.** Add exactly one `"\n"` to stdout output; add none to `postings.json`. [§1]
8. **`round()` semantics.** Python is ties-to-even; Rust `f64::round` is ties-away. Reimplement Python's rounding if the port computes scores/timings. [§4]
9. **Bytes.** `serde_json` turns `&[u8]` into an array of numbers; Python refuses bytes. Encode as a string. [§6]
10. **Non-string map keys.** `None` and non-finite float keys error in `serde_json`; Python stringifies them. [§6]
11. **`ensure_ascii` / `allow_nan` defaults** if the Python reference is regenerated without the same explicit arguments. [§6]
12. **stdout encoding and newline translation** on non-UTF-8 or Windows environments. [§6]

---

## Sources

Python:

- [`json` module docs](https://docs.python.org/3/library/json.html)
- [`Lib/json/encoder.py`](https://github.com/python/cpython/blob/main/Lib/json/encoder.py)
- [`Python/pystrtod.c`](https://github.com/python/cpython/blob/main/Python/pystrtod.c)
- [dict docs](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict)
- [numeric types docs](https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex)
- [`round` docs](https://docs.python.org/3/library/functions.html#round)

Rust:

- [`serde_json` docs](https://docs.rs/serde_json/latest/serde_json/)
- [`serde_json/src/ser.rs`](https://github.com/serde-rs/json/blob/master/src/ser.rs)
- [`serde_json/src/map.rs`](https://github.com/serde-rs/json/blob/master/src/map.rs)
- [`serde_json/src/number.rs`](https://github.com/serde-rs/json/blob/master/src/number.rs)
- [`serde_json/Cargo.toml`](https://github.com/serde-rs/json/blob/master/Cargo.toml)
- [`serde_json` v1.0.146 Cargo.toml (ryu)](https://github.com/serde-rs/json/blob/v1.0.146/Cargo.toml)
- [`serde_json` v1.0.147 Cargo.toml (zmij)](https://github.com/serde-rs/json/blob/v1.0.147/Cargo.toml)
- [`ryu/src/pretty/mod.rs`](https://github.com/dtolnay/ryu/blob/master/src/pretty/mod.rs)
- [`ryu/src/pretty/exponent.rs`](https://github.com/dtolnay/ryu/blob/master/src/pretty/exponent.rs)
- [`zmij/src/lib.rs`](https://github.com/dtolnay/zmij/blob/master/src/lib.rs)
- [Rust `str` docs](https://doc.rust-lang.org/std/primitive.str.html)
- [Rust `f64::round` docs](https://doc.rust-lang.org/std/primitive.f64.html#method.round)
