//! Python bindings for `brain.py`: generated from the signatures in `port.rs` by rust-anything.
//! Regenerate with `rust-anything refresh` after changing them.

#![allow(clippy::too_many_arguments)]
// Without the module (a front door links the crate as a plain library) nothing calls these.
#![cfg_attr(not(feature = "python-module"), allow(dead_code, unused_imports))]

use pyo3::prelude::*;

pub mod js;
pub mod port;
pub mod pyconv;
pub mod pynum;

#[allow(unused_imports)]
use pynum::Num;

fn error(message: String) -> PyErr {
    use pyo3::exceptions as e;
    const ORIGINAL_PACKAGES: &[&str] = &["brain"];
    /// The subclass that prints the message, made once per original class and kept, so every raise
    /// of the class gives the same type. It pickles through `_unpickled_error`, since pickle looks the
    /// name up and finds the original.
    fn printing<'py>(
        py: Python<'py>,
        class: &Bound<'py, pyo3::types::PyType>,
        base_str: &Bound<'py, PyAny>,
    ) -> Option<Bound<'py, pyo3::types::PyType>> {
        static MADE: pyo3::sync::PyOnceLock<Py<pyo3::types::PyDict>> = pyo3::sync::PyOnceLock::new();
        let made = MADE.get_or_init(py, || pyo3::types::PyDict::new(py).unbind()).bind(py);
        if let Ok(Some(found)) = made.get_item(class) {
            return found.cast_into().ok();
        }
        let attrs = pyo3::types::PyDict::new(py);
        attrs.set_item("__str__", base_str).ok()?;
        for key in ["__module__", "__qualname__", "__doc__"] {
            attrs.set_item(key, class.getattr(key).ok()?).ok()?;
        }
        static REDUCE: pyo3::sync::PyOnceLock<Option<Py<PyAny>>> = pyo3::sync::PyOnceLock::new();
        let reduce = REDUCE.get_or_init(py, || {
            let rebuild = NATIVE.get(py)?.bind(py).getattr("_unpickled_error").ok()?;
            let globals = pyo3::types::PyDict::new(py);
            py.run(
                cr"
def make(rebuild):
    def __reduce__(self):
        kind = f'{type(self).__module__}.{type(self).__name__}'
        state = getattr(self, '__dict__', None)
        return (rebuild, (kind, str(self)), state) if state else (rebuild, (kind, str(self)))
    return __reduce__
",
                Some(&globals),
                None,
            )
            .ok()?;
            Some(globals.get_item("make").ok()??.call1((rebuild,)).ok()?.unbind())
        });
        if let Some(reduce) = reduce {
            attrs.set_item("__reduce__", reduce.bind(py)).ok()?;
        }
        let built = py
            .import("builtins")
            .ok()?
            .getattr("type")
            .ok()?
            .call1((class.name().ok()?, (class,), attrs))
            .ok()?;
        let kept = made.call_method1("setdefault", (class, &built)).unwrap_or(built);
        kept.cast_into().ok()
    }
    /// The class made without running its `__init__`, for a constructor that takes other arguments
    /// than the message (or none): `__new__` keeps the message as the exception's `args`. A class
    /// whose own `__str__` reads what its `__init__` would have set is raised through a subclass of
    /// the same name and module that prints the message, so `except` on the class still catches it.
    fn without_init<'py>(
        py: Python<'py>,
        class: &Bound<'py, pyo3::types::PyType>,
        text: &str,
    ) -> Option<Bound<'py, PyAny>> {
        let builtins = py.import("builtins").ok()?;
        let base_str = builtins.getattr("BaseException").ok()?.getattr("__str__").ok()?;
        let target = if class.getattr("__str__").ok()?.is(&base_str) {
            class.clone()
        } else {
            printing(py, class, &base_str)?
        };
        let value = target.call_method1("__new__", (&target, text)).ok()?;
        // A `__new__` of the class's own may hand back another object: leave that one alone.
        if !value.is_instance(class).ok()? {
            return None;
        }
        // It may also drop its arguments: the message goes in `args` either way, through
        // `BaseException.args` itself, since the class may override `__setattr__`.
        builtins
            .getattr("BaseException")
            .ok()?
            .getattr("args")
            .ok()?
            .call_method1("__set__", (&value, (text,)))
            .ok()?;
        Some(value)
    }
    /// `Err("Kind: text")` for a `Kind` the match below does not know: a built-in exception's name or
    /// `package.module.Class`, called with the text, or made without its `__init__` when that takes
    /// other arguments. None when it names no `Exception` subclass or no instance can be made.
    fn named_error(kind: &str, text: &str) -> Option<PyErr> {
        Python::attach(|py| {
            // Each dotted part must be a Python identifier, by Python's own rules (`str.isidentifier`).
            let identifier = |part: &str| {
                pyo3::types::PyString::new(py, part)
                    .call_method0("isidentifier")
                    .and_then(|ok| ok.extract::<bool>())
                    .unwrap_or(false)
            };
            if !kind.split('.').all(identifier) {
                return None;
            }
            let (module, name) = kind.rsplit_once('.').unwrap_or(("builtins", kind));
            let target_mod = if module == "builtins" {
                py.import("builtins").ok()?.into_any()
            } else {
                let sys_modules = py.import("sys").ok()?.getattr("modules").ok()?;
                let top = module.split('.').next().unwrap_or(module);
                match sys_modules.get_item(module) {
                    Ok(loaded) => loaded,
                    Err(_) if ORIGINAL_PACKAGES.contains(&top) => py.import(module).ok()?.into_any(),
                    Err(_) => return None,
                }
            };
            let class = target_mod.getattr(name).ok()?;
            let class = class.cast_into::<pyo3::types::PyType>().ok()?;
            if !class.is_subclass_of::<pyo3::exceptions::PyException>().ok()? {
                return None;
            }
            let value = match class.call1((text,)) {
                Ok(value) if value.is_instance(&class).ok()? => value,
                _ => without_init(py, &class, text)?,
            };
            Some(PyErr::from_value(value))
        })
    }
    let (kind, text) = message.split_once(": ").unwrap_or(("", message.as_str()));
    let text = text.to_string();
    match kind {
        "TypeError" => e::PyTypeError::new_err(text),
        "KeyError" => e::PyKeyError::new_err(text),
        "IndexError" => e::PyIndexError::new_err(text),
        "OverflowError" => e::PyOverflowError::new_err(text),
        "ZeroDivisionError" => e::PyZeroDivisionError::new_err(text),
        "AttributeError" => e::PyAttributeError::new_err(text),
        "RuntimeError" => e::PyRuntimeError::new_err(text),
        "NotImplementedError" => e::PyNotImplementedError::new_err(text),
        "LookupError" => e::PyLookupError::new_err(text),
        "ArithmeticError" => e::PyArithmeticError::new_err(text),
        "UnicodeError" => e::PyUnicodeError::new_err(text),
        "ValueError" => e::PyValueError::new_err(text),
        _ => named_error(kind, &text).unwrap_or_else(|| e::PyValueError::new_err(message)),
    }
}

/// The native module, kept so `error()` can name `_unpickled_error` for pickle.
static NATIVE: pyo3::sync::PyOnceLock<Py<PyModule>> = pyo3::sync::PyOnceLock::new();

/// What unpickling (or copying) an error of an original class calls: the error `error()` raises
/// for `kind: text`.
#[pyfunction]
#[pyo3(name = "_unpickled_error")]
fn unpickled_error(py: Python<'_>, kind: &str, text: &str) -> Py<PyAny> {
    error(format!("{kind}: {text}")).value(py).clone().into_any().unbind()
}

mod py_str {
    use pyo3::prelude::*;
    use pyo3::types::PyString;

    fn lone(obj: &Bound<'_, PyAny>) -> bool {
        obj.is_instance_of::<PyString>() && obj.extract::<String>().is_err()
    }

    fn refused(name: &str) -> PyErr {
        pyo3::exceptions::PyTypeError::new_err(format!(
            "argument '{name}': str holds a lone surrogate, which a Rust String cannot hold"
        ))
    }

    #[allow(dead_code)]
    fn one(obj: &Bound<'_, PyAny>, name: &str) -> PyResult<String> {
        obj.extract::<String>()
            .map_err(|e| if lone(obj) { refused(name) } else { e })
    }

    #[allow(dead_code)]
    fn optional(obj: &Bound<'_, PyAny>, name: &str) -> PyResult<Option<String>> {
        if obj.is_none() { Ok(None) } else { one(obj, name).map(Some) }
    }

    #[allow(dead_code)]
    fn list(obj: &Bound<'_, PyAny>, name: &str) -> PyResult<Vec<String>> {
        obj.extract::<Vec<String>>().map_err(|e| {
            let holds_lone = !obj.is_instance_of::<PyString>()
                && obj.try_iter().is_ok_and(|items| items.flatten().any(|x| lone(&x)));
            if holds_lone { refused(name) } else { e }
        })
    }

    pub fn list_allowed_reals(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "allowed_reals")
    }

    pub fn list_ids(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "ids")
    }

    pub fn list_lines(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "lines")
    }

    pub fn list_qterms(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "qterms")
    }

    pub fn list_root_reals(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "root_reals")
    }

    pub fn list_seq(obj: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
        list(obj, "seq")
    }

    pub fn one_area(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "area")
    }

    pub fn one_body(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "body")
    }

    pub fn one_bonus(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "bonus")
    }

    pub fn one_ev_text(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "ev_text")
    }

    pub fn one_fallback(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "fallback")
    }

    pub fn one_frag(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "frag")
    }

    pub fn one_kind(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "kind")
    }

    pub fn one_line(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "line")
    }

    pub fn one_name(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "name")
    }

    pub fn one_path(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "path")
    }

    pub fn one_question(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "question")
    }

    pub fn one_raw(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "raw")
    }

    pub fn one_rel(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "rel")
    }

    pub fn one_router_desc(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "router_desc")
    }

    pub fn one_s(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "s")
    }

    pub fn one_src_rel(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "src_rel")
    }

    pub fn one_suffix(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "suffix")
    }

    pub fn one_summary(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "summary")
    }

    pub fn one_target(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "target")
    }

    pub fn one_text(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "text")
    }

    pub fn one_title(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "title")
    }

    pub fn one_w(obj: &Bound<'_, PyAny>) -> PyResult<String> {
        one(obj, "w")
    }

    pub fn optional_questions_file(obj: &Bound<'_, PyAny>) -> PyResult<Option<String>> {
        optional(obj, "questions_file")
    }
}

fn now_ms_inner(t0: f64) -> Result<f64, String> {
    let out = port::now_ms(t0)?;
    Ok(out)
}

/// `now_ms`.
#[pyfunction]
#[pyo3(name = "now_ms", signature = (t0))]
fn now_ms(t0: f64) -> PyResult<f64> {
    now_ms_inner(t0).map_err(error)
}

fn relposix_inner(root: Bound<'_, PyAny>, path: String) -> Result<String, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::relposix(root, path)?;
    Ok(out)
}

/// `relposix`.
#[pyfunction]
#[pyo3(name = "relposix", signature = (root, path))]
fn relposix(root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_path)] path: String) -> PyResult<String> {
    relposix_inner(root, path).map_err(error)
}

fn brain_dir_inner(root: Bound<'_, PyAny>) -> Result<std::path::PathBuf, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::brain_dir(root)?;
    Ok(out)
}

/// `brain_dir`.
#[pyfunction]
#[pyo3(name = "brain_dir", signature = (root))]
fn brain_dir(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    brain_dir_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn catalogue_path_inner(root: Bound<'_, PyAny>) -> Result<std::path::PathBuf, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::catalogue_path(root)?;
    Ok(out)
}

/// `catalogue_path`.
#[pyfunction]
#[pyo3(name = "catalogue_path", signature = (root))]
fn catalogue_path(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    catalogue_path_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn postings_path_inner(root: Bound<'_, PyAny>) -> Result<std::path::PathBuf, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::postings_path(root)?;
    Ok(out)
}

/// `postings_path`.
#[pyfunction]
#[pyo3(name = "postings_path", signature = (root))]
fn postings_path(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    postings_path_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn memories_dir_inner(root: Bound<'_, PyAny>) -> Result<std::path::PathBuf, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::memories_dir(root)?;
    Ok(out)
}

/// `memories_dir`.
#[pyfunction]
#[pyo3(name = "memories_dir", signature = (root))]
fn memories_dir(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    memories_dir_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn memory_index_path_inner(root: Bound<'_, PyAny>) -> Result<std::path::PathBuf, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::memory_index_path(root)?;
    Ok(out)
}

/// `memory_index_path`.
#[pyfunction]
#[pyo3(name = "memory_index_path", signature = (root))]
fn memory_index_path(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    memory_index_path_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn sha8_inner(data: Bound<'_, PyAny>) -> Result<String, String> {
    let data: Vec<u8> = crate::pyconv::FromPy::from_py(&data)?;
    let out = port::sha8(data)?;
    Ok(out)
}

/// `sha8`.
#[pyfunction]
#[pyo3(name = "sha8", signature = (data))]
fn sha8(data: Bound<'_, PyAny>) -> PyResult<String> {
    sha8_inner(data).map_err(error)
}

fn inside_inner(allowed_reals: Vec<String>, target: String) -> Result<bool, String> {
    let out = port::inside(allowed_reals, target)?;
    Ok(out)
}

/// `inside`.
#[pyfunction]
#[pyo3(name = "inside", signature = (allowed_reals, target))]
fn inside(#[pyo3(from_py_with = crate::py_str::list_allowed_reals)] allowed_reals: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_target)] target: String) -> PyResult<bool> {
    inside_inner(allowed_reals, target).map_err(error)
}

fn load_linked_inner(root: Bound<'_, PyAny>) -> Result<Vec<serde_json::Value>, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::load_linked(root)?;
    Ok(out)
}

/// `load_linked`.
#[pyfunction]
#[pyo3(name = "load_linked", signature = (root))]
fn load_linked(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    load_linked_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn allowed_reals_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::allowed_reals(root)?;
    Ok(out)
}

/// `allowed_reals`.
#[pyfunction]
#[pyo3(name = "allowed_reals", signature = (root))]
fn allowed_reals(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    allowed_reals_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn clean_cell_inner(s: String) -> Result<String, String> {
    let out = port::clean_cell(s)?;
    Ok(out)
}

/// `clean_cell`.
#[pyfunction]
#[pyo3(name = "clean_cell", signature = (s))]
fn clean_cell(#[pyo3(from_py_with = crate::py_str::one_s)] s: String) -> PyResult<String> {
    clean_cell_inner(s).map_err(error)
}

fn truncate_inner(s: String, n: i64) -> Result<String, String> {
    let out = port::truncate(s, n)?;
    Ok(out)
}

/// `truncate`.
#[pyfunction]
#[pyo3(name = "truncate", signature = (s, n))]
fn truncate(#[pyo3(from_py_with = crate::py_str::one_s)] s: String, n: i64) -> PyResult<String> {
    truncate_inner(s, n).map_err(error)
}

fn has_hard_secret_inner(text: String) -> Result<bool, String> {
    let out = port::has_hard_secret(text)?;
    Ok(out)
}

/// `has_hard_secret`.
#[pyfunction]
#[pyo3(name = "has_hard_secret", signature = (text))]
fn has_hard_secret(#[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<bool> {
    has_hard_secret_inner(text).map_err(error)
}

fn redact_inner(text: String) -> Result<serde_json::Value, String> {
    let out = port::redact(text)?;
    Ok(out)
}

/// `redact`.
#[pyfunction]
#[pyo3(name = "redact", signature = (text))]
fn redact(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<Py<PyAny>> {
    redact_inner(text).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn stem_inner(w: String) -> Result<String, String> {
    let out = port::stem(w)?;
    Ok(out)
}

/// `stem`.
#[pyfunction]
#[pyo3(name = "stem", signature = (w))]
fn stem(#[pyo3(from_py_with = crate::py_str::one_w)] w: String) -> PyResult<String> {
    stem_inner(w).map_err(error)
}

fn tokens_inner(text: String) -> Result<Vec<String>, String> {
    let out = port::tokens(text)?;
    Ok(out)
}

/// `tokens`.
#[pyfunction]
#[pyo3(name = "tokens", signature = (text))]
fn tokens(#[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<Vec<String>> {
    tokens_inner(text).map_err(error)
}

fn terms_inner(text: String) -> Result<Vec<String>, String> {
    let out = port::terms(text)?;
    Ok(out)
}

/// `terms`.
#[pyfunction]
#[pyo3(name = "terms", signature = (text))]
fn terms(#[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<Vec<String>> {
    terms_inner(text).map_err(error)
}

fn question_terms_inner(question: String) -> Result<serde_json::Value, String> {
    let out = port::question_terms(question)?;
    Ok(out)
}

/// `question_terms`.
#[pyfunction]
#[pyo3(name = "question_terms", signature = (question))]
fn question_terms(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_question)] question: String) -> PyResult<Py<PyAny>> {
    question_terms_inner(question).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn unique_inner(seq: Vec<String>) -> Result<Vec<String>, String> {
    let out = port::unique(seq)?;
    Ok(out)
}

/// `unique`.
#[pyfunction]
#[pyo3(name = "unique", signature = (seq))]
fn unique(#[pyo3(from_py_with = crate::py_str::list_seq)] seq: Vec<String>) -> PyResult<Vec<String>> {
    unique_inner(seq).map_err(error)
}

fn strip_md_inner(s: String) -> Result<String, String> {
    let out = port::strip_md(s)?;
    Ok(out)
}

/// `strip_md`.
#[pyfunction]
#[pyo3(name = "strip_md", signature = (s))]
fn strip_md(#[pyo3(from_py_with = crate::py_str::one_s)] s: String) -> PyResult<String> {
    strip_md_inner(s).map_err(error)
}

fn slug_inner(s: String) -> Result<String, String> {
    let out = port::slug(s)?;
    Ok(out)
}

/// `slug`.
#[pyfunction]
#[pyo3(name = "slug", signature = (s))]
fn slug(#[pyo3(from_py_with = crate::py_str::one_s)] s: String) -> PyResult<String> {
    slug_inner(s).map_err(error)
}

fn dir_exclusion_inner(rel: String, name: String) -> Result<Option<String>, String> {
    let out = port::dir_exclusion(rel, name)?;
    Ok(out)
}

/// `dir_exclusion`.
#[pyfunction]
#[pyo3(name = "dir_exclusion", signature = (rel, name))]
fn dir_exclusion(#[pyo3(from_py_with = crate::py_str::one_rel)] rel: String, #[pyo3(from_py_with = crate::py_str::one_name)] name: String) -> PyResult<Option<String>> {
    dir_exclusion_inner(rel, name).map_err(error)
}

fn file_exclusion_inner(rel: String, name: String, size: i64) -> Result<Option<String>, String> {
    let out = port::file_exclusion(rel, name, size)?;
    Ok(out)
}

/// `file_exclusion`.
#[pyfunction]
#[pyo3(name = "file_exclusion", signature = (rel, name, size))]
fn file_exclusion(#[pyo3(from_py_with = crate::py_str::one_rel)] rel: String, #[pyo3(from_py_with = crate::py_str::one_name)] name: String, size: i64) -> PyResult<Option<String>> {
    file_exclusion_inner(rel, name, size).map_err(error)
}

fn scan_candidates_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::scan_candidates(root)?;
    Ok(out)
}

/// `scan_candidates`.
#[pyfunction]
#[pyo3(name = "scan_candidates", signature = (root))]
fn scan_candidates(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    scan_candidates_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn load_router_map_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::load_router_map(root)?;
    Ok(out)
}

/// `load_router_map`.
#[pyfunction]
#[pyo3(name = "load_router_map", signature = (root))]
fn load_router_map(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    load_router_map_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn area_for_inner(rel: String, router_map: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let router_map: serde_json::Value = crate::pyconv::FromPy::from_py(&router_map)?;
    let out = port::area_for(rel, router_map)?;
    Ok(out)
}

/// `area_for`.
#[pyfunction]
#[pyo3(name = "area_for", signature = (rel, router_map))]
fn area_for(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_rel)] rel: String, router_map: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    area_for_inner(rel, router_map).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn render_entry_inner(e: Bound<'_, PyAny>) -> Result<String, String> {
    let e: serde_json::Value = crate::pyconv::FromPy::from_py(&e)?;
    let out = port::render_entry(e)?;
    Ok(out)
}

/// `render_entry`.
#[pyfunction]
#[pyo3(name = "render_entry", signature = (e))]
fn render_entry(e: Bound<'_, PyAny>) -> PyResult<String> {
    render_entry_inner(e).map_err(error)
}

fn parse_entry_inner(line: String, linked_prefixes: Option<Bound<'_, PyAny>>) -> Result<Option<serde_json::Value>, String> {
    let linked_prefixes: Option<Vec<String>> = match &linked_prefixes {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v).map_err(|e| crate::pyconv::argument("linked_prefixes", e))?),
    };
    let out = port::parse_entry(line, linked_prefixes)?;
    Ok(out)
}

/// `parse_entry`.
#[pyfunction]
#[pyo3(name = "parse_entry", signature = (line, linked_prefixes=None))]
fn parse_entry(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_line)] line: String, #[pyo3(from_py_with = crate::pyconv::given)] linked_prefixes: Option<Bound<'_, PyAny>>) -> PyResult<Py<PyAny>> {
    parse_entry_inner(line, linked_prefixes).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn render_catalogue_inner(entries: Bound<'_, PyAny>) -> Result<String, String> {
    let entries: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&entries)?;
    let out = port::render_catalogue(entries)?;
    Ok(out)
}

/// `render_catalogue`.
#[pyfunction]
#[pyo3(name = "render_catalogue", signature = (entries))]
fn render_catalogue(entries: Bound<'_, PyAny>) -> PyResult<String> {
    render_catalogue_inner(entries).map_err(error)
}

fn load_catalogue_inner(root: Bound<'_, PyAny>) -> Result<Option<serde_json::Value>, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::load_catalogue(root)?;
    Ok(out)
}

/// `load_catalogue`.
#[pyfunction]
#[pyo3(name = "load_catalogue", signature = (root))]
fn load_catalogue(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    load_catalogue_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn decode_inner(data: Bound<'_, PyAny>) -> Result<String, String> {
    let data: Vec<u8> = crate::pyconv::FromPy::from_py(&data)?;
    let out = port::decode(data)?;
    Ok(out)
}

/// `decode`.
#[pyfunction]
#[pyo3(name = "decode", signature = (data))]
fn decode(data: Bound<'_, PyAny>) -> PyResult<String> {
    decode_inner(data).map_err(error)
}

fn parse_sections_inner(lines: Vec<String>, suffix: String) -> Result<Vec<serde_json::Value>, String> {
    let out = port::parse_sections(lines, suffix)?;
    Ok(out)
}

/// `parse_sections`.
#[pyfunction]
#[pyo3(name = "parse_sections", signature = (lines, suffix))]
fn parse_sections(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_suffix)] suffix: String) -> PyResult<Py<PyAny>> {
    parse_sections_inner(lines, suffix).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn section_stats_inner(lines: Vec<String>, sections: Bound<'_, PyAny>) -> Result<Vec<serde_json::Value>, String> {
    let sections: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&sections)?;
    let out = port::section_stats(lines, sections)?;
    Ok(out)
}

/// `section_stats`.
#[pyfunction]
#[pyo3(name = "section_stats", signature = (lines, sections))]
fn section_stats(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, sections: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    section_stats_inner(lines, sections).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn rank_sections_inner(stats: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, bonus: String) -> Result<serde_json::Value, String> {
    let stats: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&stats)?;
    let qset: serde_json::Value = crate::pyconv::FromPy::from_py(&qset)?;
    let out = port::rank_sections(stats, qset, bonus)?;
    Ok(out)
}

/// `rank_sections`.
#[pyfunction]
#[pyo3(name = "rank_sections", signature = (stats, qset, bonus=String::from("")))]
fn rank_sections(py: Python<'_>, stats: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_bonus)] bonus: String) -> PyResult<Py<PyAny>> {
    rank_sections_inner(stats, qset, bonus).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn best_section_inner(lines: Vec<String>, sections: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, bonus: String) -> Result<serde_json::Value, String> {
    let sections: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&sections)?;
    let qset: serde_json::Value = crate::pyconv::FromPy::from_py(&qset)?;
    let out = port::best_section(lines, sections, qset, bonus)?;
    Ok(out)
}

/// `best_section`.
#[pyfunction]
#[pyo3(name = "best_section", signature = (lines, sections, qset, bonus=String::from("")))]
fn best_section(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, sections: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_bonus)] bonus: String) -> PyResult<Py<PyAny>> {
    best_section_inner(lines, sections, qset, bonus).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn bound_window_inner(lines: Vec<String>, s: i64, e: i64, qset: Bound<'_, PyAny>, dur: bool) -> Result<Option<serde_json::Value>, String> {
    let qset: serde_json::Value = crate::pyconv::FromPy::from_py(&qset)?;
    let out = port::bound_window(lines, s, e, qset, dur)?;
    Ok(out)
}

/// `bound_window`.
#[pyfunction]
#[pyo3(name = "bound_window", signature = (lines, s, e, qset, dur=false))]
fn bound_window(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, s: i64, e: i64, qset: Bound<'_, PyAny>, dur: bool) -> PyResult<Py<PyAny>> {
    bound_window_inner(lines, s, e, qset, dur).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn first_title_inner(lines: Vec<String>, suffix: String, fallback: String) -> Result<String, String> {
    let out = port::first_title(lines, suffix, fallback)?;
    Ok(out)
}

/// `first_title`.
#[pyfunction]
#[pyo3(name = "first_title", signature = (lines, suffix, fallback))]
fn first_title(#[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_suffix)] suffix: String, #[pyo3(from_py_with = crate::py_str::one_fallback)] fallback: String) -> PyResult<String> {
    first_title_inner(lines, suffix, fallback).map_err(error)
}

fn humanize_inner(name: String) -> Result<String, String> {
    let out = port::humanize(name)?;
    Ok(out)
}

/// `humanize`.
#[pyfunction]
#[pyo3(name = "humanize", signature = (name))]
fn humanize(#[pyo3(from_py_with = crate::py_str::one_name)] name: String) -> PyResult<String> {
    humanize_inner(name).map_err(error)
}

fn first_summary_inner(lines: Vec<String>, suffix: String) -> Result<String, String> {
    let out = port::first_summary(lines, suffix)?;
    Ok(out)
}

/// `first_summary`.
#[pyfunction]
#[pyo3(name = "first_summary", signature = (lines, suffix))]
fn first_summary(#[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_suffix)] suffix: String) -> PyResult<String> {
    first_summary_inner(lines, suffix).map_err(error)
}

fn kw_budget_inner(size: i64) -> Result<i64, String> {
    let out = port::kw_budget(size)?;
    Ok(out)
}

/// `kw_budget`.
#[pyfunction]
#[pyo3(name = "kw_budget", signature = (size))]
fn kw_budget(size: i64) -> PyResult<i64> {
    kw_budget_inner(size).map_err(error)
}

fn heading_budget_inner(size: i64) -> Result<i64, String> {
    let out = port::heading_budget(size)?;
    Ok(out)
}

/// `heading_budget`.
#[pyfunction]
#[pyo3(name = "heading_budget", signature = (size))]
fn heading_budget(size: i64) -> PyResult<i64> {
    heading_budget_inner(size).map_err(error)
}

fn doc_headings_inner(lines: Vec<String>, suffix: String, limit: i64) -> Result<Vec<String>, String> {
    let out = port::doc_headings(lines, suffix, limit)?;
    Ok(out)
}

/// `doc_headings`.
#[pyfunction]
#[pyo3(name = "doc_headings", signature = (lines, suffix, limit))]
fn doc_headings(#[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_suffix)] suffix: String, limit: i64) -> PyResult<Vec<String>> {
    doc_headings_inner(lines, suffix, limit).map_err(error)
}

fn body_terms_inner(text: String) -> Result<serde_json::Value, String> {
    let out = port::body_terms(text)?;
    Ok(out)
}

/// `body_terms`.
#[pyfunction]
#[pyo3(name = "body_terms", signature = (text))]
fn body_terms(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<Py<PyAny>> {
    body_terms_inner(text).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn strip_md_block_inner(text: String) -> Result<String, String> {
    let out = port::strip_md_block(text)?;
    Ok(out)
}

/// `strip_md_block`.
#[pyfunction]
#[pyo3(name = "strip_md_block", signature = (text))]
fn strip_md_block(#[pyo3(from_py_with = crate::py_str::one_text)] text: String) -> PyResult<String> {
    strip_md_block_inner(text).map_err(error)
}

fn stray_tmp_files_inner(root: Bound<'_, PyAny>) -> Result<Vec<std::path::PathBuf>, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::stray_tmp_files(root)?;
    Ok(out)
}

/// `stray_tmp_files`.
#[pyfunction]
#[pyo3(name = "stray_tmp_files", signature = (root))]
fn stray_tmp_files(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    stray_tmp_files_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn recover_tmp_inner(root: Bound<'_, PyAny>) -> Result<i64, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::recover_tmp(root)?;
    Ok(out)
}

/// `recover_tmp`.
#[pyfunction]
#[pyo3(name = "recover_tmp", signature = (root))]
fn recover_tmp(root: Bound<'_, PyAny>) -> PyResult<i64> {
    recover_tmp_inner(root).map_err(error)
}

fn build_entry_inner(rel: String, data: Bound<'_, PyAny>, kind: String, area: String, router_desc: String, idf: Option<Bound<'_, PyAny>>) -> Result<serde_json::Value, String> {
    let data: Vec<u8> = crate::pyconv::FromPy::from_py(&data)?;
    let idf: Option<serde_json::Value> = match &idf {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v)?),
    };
    let out = port::build_entry(rel, data, kind, area, router_desc, idf)?;
    Ok(out)
}

/// `build_entry`.
#[pyfunction]
#[pyo3(name = "build_entry", signature = (rel, data, kind, area, router_desc, idf=None))]
fn build_entry(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_rel)] rel: String, data: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_kind)] kind: String, #[pyo3(from_py_with = crate::py_str::one_area)] area: String, #[pyo3(from_py_with = crate::py_str::one_router_desc)] router_desc: String, idf: Option<Bound<'_, PyAny>>) -> PyResult<Py<PyAny>> {
    build_entry_inner(rel, data, kind, area, router_desc, idf).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn doc_postings_inner(rel: String, data: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let data: Vec<u8> = crate::pyconv::FromPy::from_py(&data)?;
    let out = port::doc_postings(rel, data)?;
    Ok(out)
}

/// `doc_postings`.
#[pyfunction]
#[pyo3(name = "doc_postings", signature = (rel, data))]
fn doc_postings(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_rel)] rel: String, data: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    doc_postings_inner(rel, data).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn stored_sections_inner(post: Bound<'_, PyAny>) -> Result<Option<Vec<serde_json::Value>>, String> {
    let post: serde_json::Value = crate::pyconv::FromPy::from_py(&post)?;
    let out = port::stored_sections(post)?;
    Ok(out)
}

/// `stored_sections`.
#[pyfunction]
#[pyo3(name = "stored_sections", signature = (post))]
fn stored_sections(py: Python<'_>, post: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    stored_sections_inner(post).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn load_postings_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::load_postings(root)?;
    Ok(out)
}

/// `load_postings`.
#[pyfunction]
#[pyo3(name = "load_postings", signature = (root))]
fn load_postings(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    load_postings_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn build_source_entries_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::build_source_entries(root)?;
    Ok(out)
}

/// `build_source_entries`.
#[pyfunction]
#[pyo3(name = "build_source_entries", signature = (root))]
fn build_source_entries(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    build_source_entries_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn memory_files_inner(root: Bound<'_, PyAny>) -> Result<Vec<std::path::PathBuf>, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::memory_files(root)?;
    Ok(out)
}

/// `memory_files`.
#[pyfunction]
#[pyo3(name = "memory_files", signature = (root))]
fn memory_files(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    memory_files_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn memory_supersedes_inner(lines: Vec<String>) -> Result<Vec<String>, String> {
    let out = port::memory_supersedes(lines)?;
    Ok(out)
}

/// `memory_supersedes`.
#[pyfunction]
#[pyo3(name = "memory_supersedes", signature = (lines))]
fn memory_supersedes(#[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>) -> PyResult<Vec<String>> {
    memory_supersedes_inner(lines).map_err(error)
}

fn superseded_by_inner(entries: Bound<'_, PyAny>, postings: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let entries: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&entries)?;
    let postings: serde_json::Value = crate::pyconv::FromPy::from_py(&postings)?;
    let out = port::superseded_by(entries, postings)?;
    Ok(out)
}

/// `superseded_by`.
#[pyfunction]
#[pyo3(name = "superseded_by", signature = (entries, postings))]
fn superseded_by(py: Python<'_>, entries: Bound<'_, PyAny>, postings: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    superseded_by_inner(entries, postings).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn memory_entry_inner(root: Bound<'_, PyAny>, p: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let p: std::path::PathBuf = crate::pyconv::FromPy::from_py(&p)?;
    let out = port::memory_entry(root, p)?;
    Ok(out)
}

/// `memory_entry`.
#[pyfunction]
#[pyo3(name = "memory_entry", signature = (root, p))]
fn memory_entry(py: Python<'_>, root: Bound<'_, PyAny>, p: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    memory_entry_inner(root, p).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn md_label_inner(s: String, limit: i64) -> Result<String, String> {
    let out = port::md_label(s, limit)?;
    Ok(out)
}

/// `md_label`.
#[pyfunction]
#[pyo3(name = "md_label", signature = (s, limit))]
fn md_label(#[pyo3(from_py_with = crate::py_str::one_s)] s: String, limit: i64) -> PyResult<String> {
    md_label_inner(s, limit).map_err(error)
}

fn render_memory_index_inner(entries: Bound<'_, PyAny>, superseded: Option<Bound<'_, PyAny>>) -> Result<String, String> {
    let entries: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&entries)?;
    let superseded: Option<serde_json::Value> = match &superseded {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v)?),
    };
    let out = port::render_memory_index(entries, superseded)?;
    Ok(out)
}

/// `render_memory_index`.
#[pyfunction]
#[pyo3(name = "render_memory_index", signature = (entries, superseded=None))]
fn render_memory_index(entries: Bound<'_, PyAny>, superseded: Option<Bound<'_, PyAny>>) -> PyResult<String> {
    render_memory_index_inner(entries, superseded).map_err(error)
}

fn memory_index_text_inner(root: Bound<'_, PyAny>) -> Result<String, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::memory_index_text(root)?;
    Ok(out)
}

/// `memory_index_text`.
#[pyfunction]
#[pyo3(name = "memory_index_text", signature = (root))]
fn memory_index_text(root: Bound<'_, PyAny>) -> PyResult<String> {
    memory_index_text_inner(root).map_err(error)
}

fn cmd_index_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::cmd_index(root)?;
    Ok(out)
}

/// `cmd_index`.
#[pyfunction]
#[pyo3(name = "cmd_index", signature = (root))]
fn cmd_index(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    cmd_index_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn rerank_by_section_inner(ranked: Bound<'_, PyAny>, qterms: Vec<String>, postings: Bound<'_, PyAny>, bonus: String) -> Result<Vec<serde_json::Value>, String> {
    let ranked: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&ranked)?;
    let postings: serde_json::Value = crate::pyconv::FromPy::from_py(&postings)?;
    let out = port::rerank_by_section(ranked, qterms, postings, bonus)?;
    Ok(out)
}

/// `rerank_by_section`.
#[pyfunction]
#[pyo3(name = "rerank_by_section", signature = (ranked, qterms, postings, bonus=String::from("")))]
fn rerank_by_section(py: Python<'_>, ranked: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::list_qterms)] qterms: Vec<String>, postings: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_bonus)] bonus: String) -> PyResult<Py<PyAny>> {
    rerank_by_section_inner(ranked, qterms, postings, bonus).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn authority_inner(e: Bound<'_, PyAny>) -> Result<f64, String> {
    let e: serde_json::Value = crate::pyconv::FromPy::from_py(&e)?;
    let out = port::authority(e)?;
    Ok(out)
}

/// `authority`.
#[pyfunction]
#[pyo3(name = "authority", signature = (e))]
fn authority(e: Bound<'_, PyAny>) -> PyResult<f64> {
    authority_inner(e).map_err(error)
}

fn score_entries_inner(entries: Bound<'_, PyAny>, qterms: Vec<String>, postings: Option<Bound<'_, PyAny>>) -> Result<Vec<serde_json::Value>, String> {
    let entries: Vec<serde_json::Value> = crate::pyconv::FromPy::from_py(&entries)?;
    let postings: Option<serde_json::Value> = match &postings {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v)?),
    };
    let out = port::score_entries(entries, qterms, postings)?;
    Ok(out)
}

/// `score_entries`.
#[pyfunction]
#[pyo3(name = "score_entries", signature = (entries, qterms, postings=None))]
fn score_entries(py: Python<'_>, entries: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::list_qterms)] qterms: Vec<String>, postings: Option<Bound<'_, PyAny>>) -> PyResult<Py<PyAny>> {
    score_entries_inner(entries, qterms, postings).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn read_entry_inner(root: Bound<'_, PyAny>, root_reals: Vec<String>, e: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let e: serde_json::Value = crate::pyconv::FromPy::from_py(&e)?;
    let out = port::read_entry(root, root_reals, e)?;
    Ok(out)
}

/// `read_entry`.
#[pyfunction]
#[pyo3(name = "read_entry", signature = (root, root_reals, e))]
fn read_entry(py: Python<'_>, root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::list_root_reals)] root_reals: Vec<String>, e: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    read_entry_inner(root, root_reals, e).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn resolve_pointer_inner(raw: String, src_rel: String, known: Bound<'_, PyAny>) -> Result<Option<serde_json::Value>, String> {
    let known: serde_json::Value = crate::pyconv::FromPy::from_py(&known)?;
    let out = port::resolve_pointer(raw, src_rel, known)?;
    Ok(out)
}

/// `resolve_pointer`.
#[pyfunction]
#[pyo3(name = "resolve_pointer", signature = (raw, src_rel, known))]
fn resolve_pointer(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_raw)] raw: String, #[pyo3(from_py_with = crate::py_str::one_src_rel)] src_rel: String, known: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    resolve_pointer_inner(raw, src_rel, known).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn choose_pointer_inner(ev_text: String, src_rel: String, known: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, router: bool) -> Result<Option<serde_json::Value>, String> {
    let known: serde_json::Value = crate::pyconv::FromPy::from_py(&known)?;
    let qset: serde_json::Value = crate::pyconv::FromPy::from_py(&qset)?;
    let out = port::choose_pointer(ev_text, src_rel, known, qset, router)?;
    Ok(out)
}

/// `choose_pointer`.
#[pyfunction]
#[pyo3(name = "choose_pointer", signature = (ev_text, src_rel, known, qset, router))]
fn choose_pointer(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_ev_text)] ev_text: String, #[pyo3(from_py_with = crate::py_str::one_src_rel)] src_rel: String, known: Bound<'_, PyAny>, qset: Bound<'_, PyAny>, router: bool) -> PyResult<Py<PyAny>> {
    choose_pointer_inner(ev_text, src_rel, known, qset, router).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn extract_evidence_inner(lines: Vec<String>, suffix: String, qset: Bound<'_, PyAny>, frag: String, bonus: String) -> Result<Option<serde_json::Value>, String> {
    let qset: serde_json::Value = crate::pyconv::FromPy::from_py(&qset)?;
    let out = port::extract_evidence(lines, suffix, qset, frag, bonus)?;
    Ok(out)
}

/// `extract_evidence`.
#[pyfunction]
#[pyo3(name = "extract_evidence", signature = (lines, suffix, qset, frag=String::from(""), bonus=String::from("")))]
fn extract_evidence(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::list_lines)] lines: Vec<String>, #[pyo3(from_py_with = crate::py_str::one_suffix)] suffix: String, qset: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_frag)] frag: String, #[pyo3(from_py_with = crate::py_str::one_bonus)] bonus: String) -> PyResult<Py<PyAny>> {
    extract_evidence_inner(lines, suffix, qset, frag, bonus).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn run_query_inner(root: Bound<'_, PyAny>, question: String, heal: bool) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::run_query(root, question, heal)?;
    Ok(out)
}

/// `run_query`.
#[pyfunction]
#[pyo3(name = "run_query", signature = (root, question, heal=true))]
fn run_query(py: Python<'_>, root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_question)] question: String, heal: bool) -> PyResult<Py<PyAny>> {
    run_query_inner(root, question, heal).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn validate_memory_inner(title: String, summary: String, body: String) -> Result<serde_json::Value, String> {
    let out = port::validate_memory(title, summary, body)?;
    Ok(out)
}

/// `validate_memory`.
#[pyfunction]
#[pyo3(name = "validate_memory", signature = (title, summary, body))]
fn validate_memory(py: Python<'_>, #[pyo3(from_py_with = crate::py_str::one_title)] title: String, #[pyo3(from_py_with = crate::py_str::one_summary)] summary: String, #[pyo3(from_py_with = crate::py_str::one_body)] body: String) -> PyResult<Py<PyAny>> {
    validate_memory_inner(title, summary, body).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn make_slug_inner(title: String) -> Result<String, String> {
    let out = port::make_slug(title)?;
    Ok(out)
}

/// `make_slug`.
#[pyfunction]
#[pyo3(name = "make_slug", signature = (title))]
fn make_slug(#[pyo3(from_py_with = crate::py_str::one_title)] title: String) -> PyResult<String> {
    make_slug_inner(title).map_err(error)
}

fn validate_supersedes_inner(ids: Vec<String>) -> Result<Vec<String>, String> {
    let out = port::validate_supersedes(ids)?;
    Ok(out)
}

/// `validate_supersedes`.
#[pyfunction]
#[pyo3(name = "validate_supersedes", signature = (ids))]
fn validate_supersedes(#[pyo3(from_py_with = crate::py_str::list_ids)] ids: Vec<String>) -> PyResult<Vec<String>> {
    validate_supersedes_inner(ids).map_err(error)
}

fn cmd_remember_inner(root: Bound<'_, PyAny>, title: String, summary: String, body: String, supersedes: Option<Bound<'_, PyAny>>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let supersedes: Option<Vec<String>> = match &supersedes {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v).map_err(|e| crate::pyconv::argument("supersedes", e))?),
    };
    let out = port::cmd_remember(root, title, summary, body, supersedes)?;
    Ok(out)
}

/// `cmd_remember`.
#[pyfunction]
#[pyo3(name = "cmd_remember", signature = (root, title, summary, body, supersedes=None))]
fn cmd_remember(py: Python<'_>, root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::one_title)] title: String, #[pyo3(from_py_with = crate::py_str::one_summary)] summary: String, #[pyo3(from_py_with = crate::py_str::one_body)] body: String, #[pyo3(from_py_with = crate::pyconv::given)] supersedes: Option<Bound<'_, PyAny>>) -> PyResult<Py<PyAny>> {
    cmd_remember_inner(root, title, summary, body, supersedes).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn cmd_check_inner(root: Bound<'_, PyAny>) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::cmd_check(root)?;
    Ok(out)
}

/// `cmd_check`.
#[pyfunction]
#[pyo3(name = "cmd_check", signature = (root))]
fn cmd_check(py: Python<'_>, root: Bound<'_, PyAny>) -> PyResult<Py<PyAny>> {
    cmd_check_inner(root).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn baseline_scan_inner(root: Bound<'_, PyAny>, qterms: Vec<String>, top_k: i64) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::baseline_scan(root, qterms, top_k)?;
    Ok(out)
}

/// `baseline_scan`.
#[pyfunction]
#[pyo3(name = "baseline_scan", signature = (root, qterms, top_k))]
fn baseline_scan(py: Python<'_>, root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::list_qterms)] qterms: Vec<String>, top_k: i64) -> PyResult<Py<PyAny>> {
    baseline_scan_inner(root, qterms, top_k).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn cmd_benchmark_inner(root: Bound<'_, PyAny>, questions_file: Option<String>, repeat: i64, top_k: i64) -> Result<serde_json::Value, String> {
    let root: std::path::PathBuf = crate::pyconv::FromPy::from_py(&root)?;
    let out = port::cmd_benchmark(root, questions_file, repeat, top_k)?;
    Ok(out)
}

/// `cmd_benchmark`.
#[pyfunction]
#[pyo3(name = "cmd_benchmark", signature = (root, questions_file, repeat, top_k))]
fn cmd_benchmark(py: Python<'_>, root: Bound<'_, PyAny>, #[pyo3(from_py_with = crate::py_str::optional_questions_file)] questions_file: Option<String>, repeat: i64, top_k: i64) -> PyResult<Py<PyAny>> {
    cmd_benchmark_inner(root, questions_file, repeat, top_k).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

fn run_inner(argv: Option<Bound<'_, PyAny>>) -> Result<serde_json::Value, String> {
    let argv: Option<Vec<String>> = match &argv {
        None => None,
        Some(v) => Some(crate::pyconv::FromPy::from_py(v).map_err(|e| crate::pyconv::argument("argv", e))?),
    };
    let out = port::run(argv)?;
    Ok(out)
}

/// `run`.
#[pyfunction]
#[pyo3(name = "run", signature = (argv=None))]
fn run(py: Python<'_>, argv: Option<Bound<'_, PyAny>>) -> PyResult<Py<PyAny>> {
    run_inner(argv).map_err(error).and_then(|v| crate::pyconv::ToPy::into_py(v, py))
}

#[cfg(feature = "python-module")]
#[pymodule]
#[pyo3(name = "_native")]
fn native_module(m: &Bound<'_, PyModule>) -> PyResult<()> {
    let _ = crate::NATIVE.set(m.py(), m.clone().unbind());
    m.add_function(wrap_pyfunction!(crate::unpickled_error, m)?)?;
    m.add_function(wrap_pyfunction!(crate::now_ms, m)?)?;
    m.add_function(wrap_pyfunction!(crate::relposix, m)?)?;
    m.add_function(wrap_pyfunction!(crate::brain_dir, m)?)?;
    m.add_function(wrap_pyfunction!(crate::catalogue_path, m)?)?;
    m.add_function(wrap_pyfunction!(crate::postings_path, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memories_dir, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memory_index_path, m)?)?;
    m.add_function(wrap_pyfunction!(crate::sha8, m)?)?;
    m.add_function(wrap_pyfunction!(crate::inside, m)?)?;
    m.add_function(wrap_pyfunction!(crate::load_linked, m)?)?;
    m.add_function(wrap_pyfunction!(crate::allowed_reals, m)?)?;
    m.add_function(wrap_pyfunction!(crate::clean_cell, m)?)?;
    m.add_function(wrap_pyfunction!(crate::truncate, m)?)?;
    m.add_function(wrap_pyfunction!(crate::has_hard_secret, m)?)?;
    m.add_function(wrap_pyfunction!(crate::redact, m)?)?;
    m.add_function(wrap_pyfunction!(crate::stem, m)?)?;
    m.add_function(wrap_pyfunction!(crate::tokens, m)?)?;
    m.add_function(wrap_pyfunction!(crate::terms, m)?)?;
    m.add_function(wrap_pyfunction!(crate::question_terms, m)?)?;
    m.add_function(wrap_pyfunction!(crate::unique, m)?)?;
    m.add_function(wrap_pyfunction!(crate::strip_md, m)?)?;
    m.add_function(wrap_pyfunction!(crate::slug, m)?)?;
    m.add_function(wrap_pyfunction!(crate::dir_exclusion, m)?)?;
    m.add_function(wrap_pyfunction!(crate::file_exclusion, m)?)?;
    m.add_function(wrap_pyfunction!(crate::scan_candidates, m)?)?;
    m.add_function(wrap_pyfunction!(crate::load_router_map, m)?)?;
    m.add_function(wrap_pyfunction!(crate::area_for, m)?)?;
    m.add_function(wrap_pyfunction!(crate::render_entry, m)?)?;
    m.add_function(wrap_pyfunction!(crate::parse_entry, m)?)?;
    m.add_function(wrap_pyfunction!(crate::render_catalogue, m)?)?;
    m.add_function(wrap_pyfunction!(crate::load_catalogue, m)?)?;
    m.add_function(wrap_pyfunction!(crate::decode, m)?)?;
    m.add_function(wrap_pyfunction!(crate::parse_sections, m)?)?;
    m.add_function(wrap_pyfunction!(crate::section_stats, m)?)?;
    m.add_function(wrap_pyfunction!(crate::rank_sections, m)?)?;
    m.add_function(wrap_pyfunction!(crate::best_section, m)?)?;
    m.add_function(wrap_pyfunction!(crate::bound_window, m)?)?;
    m.add_function(wrap_pyfunction!(crate::first_title, m)?)?;
    m.add_function(wrap_pyfunction!(crate::humanize, m)?)?;
    m.add_function(wrap_pyfunction!(crate::first_summary, m)?)?;
    m.add_function(wrap_pyfunction!(crate::kw_budget, m)?)?;
    m.add_function(wrap_pyfunction!(crate::heading_budget, m)?)?;
    m.add_function(wrap_pyfunction!(crate::doc_headings, m)?)?;
    m.add_function(wrap_pyfunction!(crate::body_terms, m)?)?;
    m.add_function(wrap_pyfunction!(crate::strip_md_block, m)?)?;
    m.add_function(wrap_pyfunction!(crate::stray_tmp_files, m)?)?;
    m.add_function(wrap_pyfunction!(crate::recover_tmp, m)?)?;
    m.add_function(wrap_pyfunction!(crate::build_entry, m)?)?;
    m.add_function(wrap_pyfunction!(crate::doc_postings, m)?)?;
    m.add_function(wrap_pyfunction!(crate::stored_sections, m)?)?;
    m.add_function(wrap_pyfunction!(crate::load_postings, m)?)?;
    m.add_function(wrap_pyfunction!(crate::build_source_entries, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memory_files, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memory_supersedes, m)?)?;
    m.add_function(wrap_pyfunction!(crate::superseded_by, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memory_entry, m)?)?;
    m.add_function(wrap_pyfunction!(crate::md_label, m)?)?;
    m.add_function(wrap_pyfunction!(crate::render_memory_index, m)?)?;
    m.add_function(wrap_pyfunction!(crate::memory_index_text, m)?)?;
    m.add_function(wrap_pyfunction!(crate::cmd_index, m)?)?;
    m.add_function(wrap_pyfunction!(crate::rerank_by_section, m)?)?;
    m.add_function(wrap_pyfunction!(crate::authority, m)?)?;
    m.add_function(wrap_pyfunction!(crate::score_entries, m)?)?;
    m.add_function(wrap_pyfunction!(crate::read_entry, m)?)?;
    m.add_function(wrap_pyfunction!(crate::resolve_pointer, m)?)?;
    m.add_function(wrap_pyfunction!(crate::choose_pointer, m)?)?;
    m.add_function(wrap_pyfunction!(crate::extract_evidence, m)?)?;
    m.add_function(wrap_pyfunction!(crate::run_query, m)?)?;
    m.add_function(wrap_pyfunction!(crate::validate_memory, m)?)?;
    m.add_function(wrap_pyfunction!(crate::make_slug, m)?)?;
    m.add_function(wrap_pyfunction!(crate::validate_supersedes, m)?)?;
    m.add_function(wrap_pyfunction!(crate::cmd_remember, m)?)?;
    m.add_function(wrap_pyfunction!(crate::cmd_check, m)?)?;
    m.add_function(wrap_pyfunction!(crate::baseline_scan, m)?)?;
    m.add_function(wrap_pyfunction!(crate::cmd_benchmark, m)?)?;
    m.add_function(wrap_pyfunction!(crate::run, m)?)?;
    Ok(())
}
