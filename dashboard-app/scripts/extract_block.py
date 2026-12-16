#!/usr/bin/env python3
"""
extract_block.py — deterministic Python function/block extraction (stdlib ast).

  python scripts/extract_block.py inspect <file.py> [--min-lines 15] [--max-args N] [--sort args]
  python scripts/extract_block.py extract <file.py> <startLine> <endLine> <func_name> [flags]
  python scripts/extract_block.py batch   <file.py> <plan.json> [flags]

  plan.json = [{ "start": 22, "end": 41, "name": "filter_records", "out": "optional/path.py" }, ...]
  flags:  --out <path>   --dry-run   --force   --no-check
          --allow-errors   --no-move   --format

Safety model: every extraction is prepared in memory, checked in a sandboxed workspace
(syntax + mypy/pyright if installed), and written to disk only if it introduces no NEW
errors (unless --allow-errors). Batch mode resolves every range up front so line numbers
never shift between extractions.
"""

from __future__ import annotations

import argparse
import ast
import builtins
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

MAX_WIDTH = 100
BUILTINS = set(dir(builtins))
EXTRACTABLE_TYPES = (
    ast.FunctionDef,
    ast.AsyncFunctionDef,
    ast.If,
    ast.For,
    ast.AsyncFor,
    ast.While,
    ast.With,
    ast.AsyncWith,
    ast.Try,
)


# ---------------------------------------------------------------------------
# Data Structures
# ---------------------------------------------------------------------------


@dataclass
class ImportNeed:
    module: str | None  # None for `import foo`
    name: str
    asname: str | None
    level: int = 0
    is_from: bool = False

    def render(self, source_file: Path, out_file: Path) -> str:
        alias = f" as {self.asname}" if self.asname else ""
        if not self.is_from:
            return f"import {self.name}{alias}"
        mod = self.module or ""
        if self.level > 0:
            base = source_file.parent
            for _ in range(self.level - 1):
                base = base.parent
            target = (base / mod.replace(".", "/")).resolve()
            rel = os.path.relpath(target, out_file.parent.resolve())
            dots = "."
            parts: list[str] = []
            for p in Path(rel).parts:
                if p == "..":
                    dots += "."
                elif p != ".":
                    parts.append(p)
            mod = f"{dots}{'.'.join(parts)}"
        return f"from {mod} import {self.name}{alias}"


@dataclass
class Analysis:
    args: dict[str, str] = field(default_factory=dict)  # param -> type hint
    returns: list[str] = field(default_factory=list)  # vars assigned inside & read after
    imports: list[ImportNeed] = field(default_factory=list)
    module_decls: dict[str, ast.AST] = field(default_factory=dict)
    warnings: list[str] = field(default_factory=list)
    is_async: bool = False
    is_function_def: bool = False


@dataclass
class Spec:
    start: int
    end: int
    name: str
    out: str | None = None


@dataclass
class Options:
    dry_run: bool = False
    force: bool = False
    check: bool = True
    allow_errors: bool = False
    move: bool = True
    format: bool = False


@dataclass
class Diag:
    file: str
    line: int | None
    code: str
    message: str


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def fail(message: str, **extra: Any) -> None:
    print(json.dumps({"status": "error", "message": message, **extra}, indent=2), file=sys.stderr)
    sys.exit(1)


def node_range(node: ast.AST) -> tuple[int, int]:
    start = getattr(node, "lineno", 0)
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and node.decorator_list:
        start = min(d.lineno for d in node.decorator_list)
    end = getattr(node, "end_lineno", start)
    return start, end


def detect_indent(text: str) -> str:
    for line in text.splitlines():
        if line.startswith("\t"):
            return "\t"
        m = re.match(r"^( +)\S", line)
        if m and len(m.group(1)) in (2, 4):
            return m.group(1)
    return "    "


def leading_indent(line: str) -> str:
    return line[: len(line) - len(line.lstrip(" \t"))]


def dedent_lines(lines: list[str], new_indent: str) -> str:
    non_empty = [l for l in lines if l.strip()]
    if not non_empty:
        return "\n".join(lines)
    base = min(len(leading_indent(l)) for l in non_empty)
    return "\n".join(f"{new_indent}{l[base:]}" if l.strip() else "" for l in lines)


def module_import_spec(source_file: Path, out_file: Path) -> str:
    rel = os.path.relpath(out_file.with_suffix(""), source_file.parent)
    parts = Path(rel).parts
    if parts[0] != ".." and (source_file.parent / "__init__.py").exists():
        return "." + ".".join(parts)
    if parts[0] == "..":
        dots = "."
        clean = []
        for p in parts:
            if p == "..":
                dots += "."
            elif p != ".":
                clean.append(p)
        return f"{dots}{'.'.join(clean)}"
    return ".".join(parts)


# ---------------------------------------------------------------------------
# Scope & Symbol Analysis
# ---------------------------------------------------------------------------


class ModuleIndex:
    def __init__(self, tree: ast.Module):
        self.imports: dict[str, ImportNeed] = {}
        self.module_defs: dict[str, ast.AST] = {}
        self.type_hints: dict[str, str] = {}

        for node in tree.body:
            if isinstance(node, ast.Import):
                for alias in node.names:
                    local = alias.asname or alias.name.split(".")[0]
                    self.imports[local] = ImportNeed(None, alias.name, alias.asname, 0, False)
            elif isinstance(node, ast.ImportFrom):
                for alias in node.names:
                    local = alias.asname or alias.name
                    self.imports[local] = ImportNeed(node.module, alias.name, alias.asname, node.level, True)
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                self.module_defs[node.name] = node
            elif isinstance(node, ast.Assign):
                for t in node.targets:
                    if isinstance(t, ast.Name):
                        self.module_defs[t.id] = node
            elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
                self.module_defs[node.target.id] = node
                self.type_hints[node.target.id] = ast.unparse(node.annotation)

        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                for a in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                    if a.annotation:
                        self.type_hints[a.arg] = ast.unparse(a.annotation)
                if node.args.vararg and node.args.vararg.annotation:
                    self.type_hints[node.args.vararg.arg] = f"tuple[{ast.unparse(node.args.vararg.annotation)}, ...]"
                if node.args.kwarg and node.args.kwarg.annotation:
                    self.type_hints[node.args.kwarg.arg] = f"dict[str, {ast.unparse(node.args.kwarg.annotation)}]"
            elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
                self.type_hints.setdefault(node.target.id, ast.unparse(node.annotation))


def find_enclosing_function(tree: ast.Module, start: int, end: int) -> ast.FunctionDef | ast.AsyncFunctionDef | None:
    best = None
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            s, e = node_range(node)
            if s <= start and e >= end and not (s == start and e == end):
                best = node
    return best


def collect_extractable_nodes(tree: ast.Module) -> list[ast.AST]:
    nodes: list[ast.AST] = []
    for node in ast.walk(tree):
        if isinstance(node, EXTRACTABLE_TYPES):
            nodes.append(node)
    return nodes


def analyze_node(
    tree: ast.Module,
    target: ast.AST,
    mod_index: ModuleIndex,
    source_path: Path,
) -> Analysis:
    start, end = node_range(target)
    res = Analysis()
    res.is_function_def = isinstance(target, (ast.FunctionDef, ast.AsyncFunctionDef))
    body_nodes = target.body if res.is_function_def else [target]

    for n in ast.walk(target):
        if isinstance(n, (ast.Await, ast.AsyncFor, ast.AsyncWith)) or isinstance(target, ast.AsyncFunctionDef):
            res.is_async = True
        if not res.is_function_def and isinstance(n, ast.Return):
            res.warnings.append("block contains 'return' statement; verify control flow after extraction")

    bound_inside: set[str] = set()
    if res.is_function_def:
        fn: ast.FunctionDef | ast.AsyncFunctionDef = target  # type: ignore
        for a in fn.args.posonlyargs + fn.args.args + fn.args.kwonlyargs:
            bound_inside.add(a.arg)
            res.args[a.arg] = ast.unparse(a.annotation) if a.annotation else "Any"
        if fn.args.vararg:
            bound_inside.add(fn.args.vararg.arg)
            res.args[f"*{fn.args.vararg.arg}"] = (
                ast.unparse(fn.args.vararg.annotation) if fn.args.vararg.annotation else "Any"
            )
        if fn.args.kwarg:
            bound_inside.add(fn.args.kwarg.arg)
            res.args[f"**{fn.args.kwarg.arg}"] = (
                ast.unparse(fn.args.kwarg.annotation) if fn.args.kwarg.annotation else "Any"
            )

    read_inside: list[str] = []
    seen_reads: set[str] = set()

    for bnode in body_nodes:
        for child in ast.walk(bnode):
            if isinstance(child, ast.Name):
                if isinstance(child.ctx, (ast.Store, ast.Param)):
                    bound_inside.add(child.id)
                elif isinstance(child.ctx, ast.Load) and child.id not in seen_reads:
                    seen_reads.add(child.id)
                    read_inside.append(child.id)
            elif isinstance(child, ast.comprehension):
                for t in ast.walk(child.target):
                    if isinstance(t, ast.Name):
                        bound_inside.add(t.id)
            elif isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and child is not target:
                bound_inside.add(child.name)

    seen_imports: set[str] = set()
    for ident in read_inside:
        if ident in bound_inside or ident in BUILTINS:
            continue
        if ident in mod_index.imports:
            if ident not in seen_imports:
                seen_imports.add(ident)
                res.imports.append(mod_index.imports[ident])
            continue
        if ident in mod_index.module_defs:
            defn = mod_index.module_defs[ident]
            if isinstance(defn, ast.ClassDef):
                res.imports.append(ImportNeed(source_path.stem, ident, None, 1, True))
                res.warnings.append(f'class "{ident}" is imported from {source_path.name}; avoid circular imports')
            else:
                res.module_decls[ident] = defn
                if not res.is_function_def:
                    res.args[ident] = mod_index.type_hints.get(ident, "Any")
            continue

        if not res.is_function_def:
            res.args[ident] = mod_index.type_hints.get(ident, "Any")
        else:
            res.warnings.append(f'"{ident}" comes from an enclosing function scope; pass it explicitly')

    if res.is_function_def:
        fn = target  # type: ignore
        sig_nodes = [fn.returns] if fn.returns else []
        sig_nodes.extend(
            a.annotation for a in (fn.args.posonlyargs + fn.args.args + fn.args.kwonlyargs) if a.annotation
        )
        for sn in sig_nodes:
            for child in ast.walk(sn):
                if isinstance(child, ast.Name) and child.id in mod_index.imports and child.id not in seen_imports:
                    seen_imports.add(child.id)
                    res.imports.append(mod_index.imports[child.id])

    if not res.is_function_def:
        enclosing = find_enclosing_function(tree, start, end)
        if enclosing:
            reads_after = {
                child.id
                for child in ast.walk(enclosing)
                if isinstance(child, ast.Name)
                and isinstance(child.ctx, ast.Load)
                and getattr(child, "lineno", 0) > end
            }
            res.returns = [v for v in sorted(bound_inside) if v in reads_after and not v.startswith("_")]

    return res


# ---------------------------------------------------------------------------
# Moving Module-Level Helpers
# ---------------------------------------------------------------------------


@dataclass
class MovedDecl:
    name: str
    start: int
    end: int
    text: str
    deps: Analysis


def plan_module_moves(
    tree: ast.Module,
    lines: list[str],
    analysis: Analysis,
    target: ast.AST,
    mod_index: ModuleIndex,
    source_path: Path,
) -> list[MovedDecl]:
    t_start, t_end = node_range(target)
    moved: list[MovedDecl] = []

    for name, decl in analysis.module_decls.items():
        if not name.startswith("_"):
            continue  # only private module helpers move automatically; public symbols stay shared
        if not isinstance(decl, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Assign, ast.AnnAssign)):
            continue
        d_start, d_end = node_range(decl)

        # Ensure no reference exists outside the declaration itself and the target subtree
        used_elsewhere = False
        for node in ast.walk(tree):
            if isinstance(node, ast.Name) and node.id == name:
                ln = getattr(node, "lineno", 0)
                if not ((d_start <= ln <= d_end) or (t_start <= ln <= t_end)):
                    used_elsewhere = True
                    break
        if used_elsewhere:
            continue

        deps = analyze_node(tree, decl, mod_index, source_path)
        if deps.module_decls:
            continue  # depends on other module globals: keep as param/ref

        text = "\n".join(lines[d_start - 1 : d_end])
        moved.append(MovedDecl(name=name, start=d_start, end=d_end, text=text, deps=deps))

    return sorted(moved, key=lambda m: m.start)


# ---------------------------------------------------------------------------
# Formatting & Import Rendering
# ---------------------------------------------------------------------------


def render_imports(needs: list[ImportNeed], source_file: Path, out_file: Path, need_any: bool) -> str:
    rendered: set[str] = set()
    if need_any:
        rendered.add("from typing import Any")
    for n in needs:
        rendered.add(n.render(source_file, out_file))

    stdlib_or_pkg = sorted(r for r in rendered if not r.startswith("from ."))
    relative = sorted(r for r in rendered if r.startswith("from ."))
    groups = []
    if stdlib_or_pkg:
        groups.append("\n".join(stdlib_or_pkg))
    if relative:
        groups.append("\n".join(relative))
    return "\n\n".join(groups)


def build_signature(name: str, args: dict[str, str], returns: list[str], is_async: bool, unit: str) -> str:
    prefix = "async def" if is_async else "def"
    params = [
        f"{k}: {v}" if not k.startswith("*") else f"{k}: {v}"
        for k, v in args.items()
    ]
    if not returns:
        ret_ann = "None"
    elif len(returns) == 1:
        ret_ann = "Any"
    else:
        ret_ann = f"tuple[{', '.join('Any' for _ in returns)}]"

    one_line = f"{prefix} {name}({', '.join(params)}) -> {ret_ann}:"
    if len(one_line) <= MAX_WIDTH or not params:
        return one_line
    joined = f"\n".join(f"{unit}{p}," for p in params)
    return f"{prefix} {name}(\n{joined}\n) -> {ret_ann}:"


def insert_imports_into_parent(lines: list[str], new_imports: list[str]) -> list[str]:
    if not new_imports:
        return lines
    tree = ast.parse("\n".join(lines))
    insert_after = 0

    # Skip module docstring and __future__ imports
    idx = 0
    if (
        tree.body
        and isinstance(tree.body[0], ast.Expr)
        and isinstance(tree.body[0].value, ast.Constant)
        and isinstance(tree.body[0].value.value, str)
    ):
        insert_after = node_range(tree.body[0])[1]
        idx = 1

    while idx < len(tree.body):
        stmt = tree.body[idx]
        if isinstance(stmt, (ast.Import, ast.ImportFrom)):
            insert_after = node_range(stmt)[1]
            idx += 1
        else:
            break

    return lines[:insert_after] + new_imports + lines[insert_after:]


def prune_unused_imports(source_text: str, candidates: set[str]) -> str:
    if not candidates:
        return source_text
    tree = ast.parse(source_text)
    used_names = {
        n.id
        for n in ast.walk(tree)
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)
    }
    # Also include attribute bases (e.g. `os.path` -> `os`)
    for n in ast.walk(tree):
        if isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name):
            used_names.add(n.value.id)

    unused = {c for c in candidates if c not in used_names}
    if not unused:
        return source_text

    lines = source_text.splitlines()
    for stmt in reversed(tree.body):
        if not isinstance(stmt, (ast.Import, ast.ImportFrom)):
            continue
        s, e = node_range(stmt)
        kept = []
        changed = False
        for alias in stmt.names:
            local = alias.asname or alias.name.split(".")[0]
            if local in unused:
                changed = True
            else:
                kept.append(f"{alias.name} as {alias.asname}" if alias.asname else alias.name)
        if not changed:
            continue
        if not kept:
            del lines[s - 1 : e]
        elif isinstance(stmt, ast.Import):
            lines[s - 1 : e] = [f"import {', '.join(kept)}"]
        else:
            dots = "." * stmt.level
            mod = stmt.module or ""
            lines[s - 1 : e] = [f"from {dots}{mod} import {', '.join(kept)}"]

    return "\n".join(lines) + ("\n" if source_text.endswith("\n") else "")


# ---------------------------------------------------------------------------
# Diagnostics & Formatting
# ---------------------------------------------------------------------------


def collect_diagnostics(files: list[Path], root_dir: Path) -> list[Diag]:
    diags: list[Diag] = []
    # 1. Syntax check via ast.parse
    for f in files:
        try:
            ast.parse(f.read_text(encoding="utf-8"), filename=str(f))
        except SyntaxError as exc:
            diags.append(Diag(str(f.relative_to(root_dir)), exc.lineno, "SyntaxError", exc.msg))
    if diags:
        return diags

    # 2. Run pyright or mypy if installed in environment
    rel_files = [str(f.relative_to(root_dir)) for f in files]
    if shutil.which("pyright"):
        proc = subprocess.run(
            ["pyright", "--outputjson", *rel_files],
            cwd=root_dir,
            capture_output=True,
            text=True,
        )
        try:
            data = json.loads(proc.stdout)
            for d in data.get("generalDiagnostics", []):
                if d.get("severity") == "error":
                    diags.append(
                        Diag(
                            file=os.path.relpath(d.get("file", ""), root_dir),
                            line=d.get("range", {}).get("start", {}).get("line", 0) + 1,
                            code=d.get("rule", "pyright"),
                            message=d.get("message", "").splitlines()[0],
                        )
                    )
        except json.JSONDecodeError:
            pass
    elif shutil.which("mypy"):
        proc = subprocess.run(
            ["mypy", "--no-error-summary", "--show-error-codes", *rel_files],
            cwd=root_dir,
            capture_output=True,
            text=True,
        )
        for line in proc.stdout.splitlines():
            m = re.match(r"^([^:]+):(\d+): error: (.+?)(?:\s+\[([^\]]+)\])?$", line)
            if m:
                diags.append(Diag(m.group(1), int(m.group(2)), m.group(4) or "mypy", m.group(3)))

    return diags


def new_errors(before: list[Diag], after: list[Diag]) -> list[Diag]:
    pool: dict[tuple[str, str], int] = {}
    for d in before:
        pool[(d.code, d.message)] = pool.get((d.code, d.message), 0) + 1
    out: list[Diag] = []
    for d in after:
        key = (d.code, d.message)
        if pool.get(key, 0) > 0:
            pool[key] -= 1
        else:
            out.append(d)
    return out


def run_formatter(files: list[Path]) -> str | None:
    cwd = Path.cwd()
    pyproject = cwd / "pyproject.toml"
    py_text = pyproject.read_text(encoding="utf-8") if pyproject.exists() else ""

    if shutil.which("ruff") and ((cwd / "ruff.toml").exists() or (cwd / ".ruff.toml").exists() or "[tool.ruff" in py_text):
        r = subprocess.run(["ruff", "format", *[str(f) for f in files]], capture_output=True)
        return "ruff" if r.returncode == 0 else "ruff (failed)"
    if shutil.which("black") and "[tool.black" in py_text:
        r = subprocess.run(["black", "--quiet", *[str(f) for f in files]], capture_output=True)
        return "black" if r.returncode == 0 else "black (failed)"
    return None


# ---------------------------------------------------------------------------
# Commands: inspect & extract / batch
# ---------------------------------------------------------------------------


def run_inspect(file_path: str, min_lines: int, max_args: int, sort_by: str) -> None:
    abs_path = Path(file_path).resolve()
    if not abs_path.exists():
        fail(f"File not found: {file_path}")
    source = abs_path.read_text(encoding="utf-8")
    tree = ast.parse(source, filename=str(abs_path))
    mod_index = ModuleIndex(tree)

    candidates = []
    for node in collect_extractable_nodes(tree):
        start, end = node_range(node)
        line_count = end - start + 1
        if line_count < min_lines:
            continue
        analysis = analyze_node(tree, node, mod_index, abs_path)
        if len(analysis.args) > max_args:
            continue
        kind = getattr(node, "name", None) or type(node).__name__
        candidates.append(
            {
                "kind": kind,
                "lines": f"{start}-{end}",
                "lineCount": line_count,
                "argCount": len(analysis.args),
                "inferredArgs": analysis.args,
                **({"returns": analysis.returns} if analysis.returns else {}),
                **({"moduleScopeRefs": list(analysis.module_decls.keys())} if analysis.module_decls else {}),
                "carriedImports": sorted({imp.render(abs_path, abs_path) for imp in analysis.imports}),
                **({"warnings": sorted(set(analysis.warnings))} if analysis.warnings else {}),
            }
        )

    if sort_by == "args":
        candidates.sort(key=lambda c: (c["argCount"], -c["lineCount"]))
    else:
        candidates.sort(key=lambda c: (int(c["lines"].split("-")[0]), -c["lineCount"]))

    print(
        json.dumps(
            {
                "file": file_path,
                "totalLines": len(source.splitlines()),
                "extractionCandidates": candidates,
            },
            indent=2,
        )
    )


def run_extract(file_path: str, specs: list[Spec], opts: Options) -> None:
    if not specs:
        fail("plan is empty")
    abs_source = Path(file_path).resolve()
    if not abs_source.exists():
        fail(f"File not found: {file_path}")

    names: set[str] = set()
    outs: set[Path] = set()
    planned: list[tuple[Spec, Path, ast.AST]] = []

    source_text = abs_source.read_text(encoding="utf-8")
    source_lines = source_text.splitlines()
    tree = ast.parse(source_text, filename=str(abs_source))
    mod_index = ModuleIndex(tree)
    all_nodes = collect_extractable_nodes(tree)

    for s in specs:
        if not s.name.isidentifier() or s.name in BUILTINS:
            fail(f'"{s.name}" is not a valid Python identifier')
        if s.start > s.end or s.start < 1:
            fail(f"bad range for {s.name}: start and end must be integers with 1 <= start <= end")
        out_file = Path(s.out).resolve() if s.out else (abs_source.parent / f"{s.name}.py").resolve()
        if s.name in names:
            fail(f'duplicate function name "{s.name}" in plan')
        if out_file in outs:
            fail(f"two extractions would write to {os.path.relpath(out_file)}")
        if out_file == abs_source:
            fail("an output file must differ from the source file")
        if out_file.exists() and not opts.force:
            fail(f"{os.path.relpath(out_file)} already exists (use --force to overwrite)")

        matches = [n for n in all_nodes if node_range(n) == (s.start, s.end)]
        # Moving a function out under its own name is the normal case; the name
        # only clashes when something else in the module already owns it.
        moving_self = bool(matches) and isinstance(
            matches[0], (ast.FunctionDef, ast.AsyncFunctionDef)
        ) and matches[0].name == s.name
        if not moving_self and (s.name in mod_index.module_defs or s.name in mod_index.imports):
            fail(f"{abs_source.name} already declares or imports \"{s.name}\"")

        if not matches:
            inside = [
                f"{node_range(n)[0]}-{node_range(n)[1]}"
                for n in all_nodes
                if node_range(n)[0] >= s.start and node_range(n)[1] <= s.end
            ]
            fail(
                f"No single extractable AST node spans lines {s.start}-{s.end} ({s.name}).",
                hint="Run `inspect` and use a range it printed.",
                nodesInsideRange=inside,
            )
        names.add(s.name)
        outs.add(out_file)
        planned.append((s, out_file, matches[0]))

    by_start = sorted(planned, key=lambda p: p[0].start)
    for i in range(1, len(by_start)):
        if by_start[i][0].start <= by_start[i - 1][0].end:
            fail(
                f"ranges for {by_start[i - 1][0].name} and {by_start[i][0].name} overlap or nest",
                hint="Batch ranges must be disjoint. Extract inner blocks in a later run.",
            )

    unit = detect_indent(source_text)
    updated_lines = list(source_lines)
    carried_names: set[str] = set()
    new_files: dict[Path, str] = {}
    new_imports: list[str] = []
    summaries: list[dict[str, Any]] = []
    moved_ranges: list[tuple[int, int]] = []

    # Process bottom-up so line replacements never shift earlier indices
    for spec, out_file, target in sorted(planned, key=lambda p: p[0].start, reverse=True):
        analysis = analyze_node(tree, target, mod_index, abs_source)
        moved = (
            plan_module_moves(tree, source_lines, analysis, target, mod_index, abs_source)
            if opts.move
            else []
        )

        all_imports = list(analysis.imports)
        for m in moved:
            all_imports.extend(m.deps.imports)
            analysis.warnings.extend(m.deps.warnings)
            analysis.args.pop(m.name, None)
            analysis.module_decls.pop(m.name, None)
            moved_ranges.append((m.start, m.end))

        for imp in all_imports:
            carried_names.add(imp.asname or imp.name.split(".")[0])

        raw_block = updated_lines[spec.start - 1 : spec.end]
        block_indent = leading_indent(raw_block[0])

        if analysis.is_function_def:
            fn_text = dedent_lines(raw_block, "")
            # Rename if requested name differs from original def name
            orig_name = getattr(target, "name")
            if orig_name != spec.name:
                fn_text = re.sub(
                    rf"^(\s*(?:async\s+)?def\s+){re.escape(orig_name)}\b",
                    rf"\1{spec.name}",
                    fn_text,
                    count=1,
                    flags=re.MULTILINE,
                )
            need_any = "Any" in fn_text and "Any" not in carried_names
            body_code = fn_text
        else:
            need_any = True
            sig = build_signature(spec.name, analysis.args, analysis.returns, analysis.is_async, unit)
            dedented = dedent_lines(raw_block, unit)
            ret_line = f"\n{unit}return {', '.join(analysis.returns)}" if analysis.returns else ""
            body_code = f"{sig}\n{dedented}{ret_line}"

        import_block = render_imports(all_imports, abs_source, out_file, need_any)
        moved_block = "\n\n".join(m.text for m in moved)
        new_file_text = "\n\n".join(part for part in [import_block, moved_block, body_code] if part) + "\n"
        new_files[out_file] = new_file_text

        # Replace target in parent file
        if analysis.is_function_def and block_indent == "":
            # Top-level function moved out and imported at module top
            del updated_lines[spec.start - 1 : spec.end]
        else:
            call_args = ", ".join(k.lstrip("*") for k in analysis.args.keys())
            await_kw = "await " if analysis.is_async else ""
            call_expr = f"{await_kw}{spec.name}({call_args})"
            if analysis.returns:
                lhs = ", ".join(analysis.returns)
                replacement = f"{block_indent}{lhs} = {call_expr}"
            else:
                replacement = f"{block_indent}{call_expr}"
            updated_lines[spec.start - 1 : spec.end] = [replacement]

        mod_spec = module_import_spec(abs_source, out_file)
        new_imports.append(f"from {mod_spec} import {spec.name}")

        summaries.append(
            {
                "function": spec.name,
                "createdFile": os.path.relpath(out_file),
                "args": list(analysis.args.keys()),
                **({"returns": analysis.returns} if analysis.returns else {}),
                **({"movedIntoModule": [m.name for m in moved]} if moved else {}),
                **(
                    {
                        "moduleScopeRefs": list(analysis.module_decls.keys()),
                        "note": "shared module-level values remain in parent; consider a shared module",
                    }
                    if analysis.module_decls
                    else {}
                ),
                **({"warnings": sorted(set(analysis.warnings))} if analysis.warnings else {}),
            }
        )

    # Remove moved private helpers in reverse line order
    for m_start, m_end in sorted(set(moved_ranges), reverse=True):
        del updated_lines[m_start - 1 : m_end]

    new_imports.reverse()
    updated_lines = insert_imports_into_parent(updated_lines, new_imports)
    final_parent_text = prune_unused_imports(
        "\n".join(updated_lines) + ("\n" if source_text.endswith("\n") else ""),
        carried_names,
    )

    # Sandboxed check before touching disk
    introduced: list[Diag] = []
    if opts.check:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            common_root = Path(os.path.commonpath([str(abs_source), *(str(p) for p in new_files)]))
            rel_parent = abs_source.relative_to(common_root)
            sandbox_parent = tmp_root / rel_parent
            sandbox_parent.parent.mkdir(parents=True, exist_ok=True)
            sandbox_parent.write_text(source_text, encoding="utf-8")
            baseline = collect_diagnostics([sandbox_parent], tmp_root)

            sandbox_parent.write_text(final_parent_text, encoding="utf-8")
            sandbox_targets = [sandbox_parent]
            for out_p, content in new_files.items():
                sp = tmp_root / out_p.relative_to(common_root)
                sp.parent.mkdir(parents=True, exist_ok=True)
                sp.write_text(content, encoding="utf-8")
                sandbox_targets.append(sp)

            after = collect_diagnostics(sandbox_targets, tmp_root)
            introduced = new_errors(baseline, after)

    summaries.reverse()
    common_out = {
        "updatedParent": os.path.relpath(abs_source),
        "extractions": summaries,
    }

    if introduced and not opts.allow_errors:
        print(
            json.dumps(
                {
                    "status": "rejected",
                    "reason": "extraction would introduce errors; nothing was written",
                    **common_out,
                    "introducedErrors": [d.__dict__ for d in introduced],
                },
                indent=2,
            )
        )
        sys.exit(2)

    if opts.dry_run:
        previews = {os.path.relpath(p): txt for p, txt in new_files.items()}
        print(
            json.dumps(
                {
                    "status": "dry-run",
                    **common_out,
                    **({"introducedErrors": [d.__dict__ for d in introduced]} if introduced else {}),
                    "newFilePreviews": previews,
                },
                indent=2,
            )
        )
        return

    for out_p, content in new_files.items():
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(content, encoding="utf-8")
    abs_source.write_text(final_parent_text, encoding="utf-8")

    written = [abs_source, *new_files.keys()]
    formatter = run_formatter(written) if opts.format else None
    print(
        json.dumps(
            {
                "status": "extracted",
                **common_out,
                "checked": opts.check,
                **({"formatter": formatter or "none detected"} if opts.format else {}),
                **({"introducedErrors": [d.__dict__ for d in introduced]} if introduced else {}),
            },
            indent=2,
        )
    )


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def main() -> None:
    parser = argparse.ArgumentParser(
        prog="extract_block.py",
        description="Deterministic Python function/block extraction.",
    )
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_inspect = sub.add_parser("inspect", help="Inspect extractable blocks in a Python file")
    p_inspect.add_argument("file", help="Path to .py file")
    p_inspect.add_argument("--min-lines", type=int, default=15)
    p_inspect.add_argument("--max-args", type=int, default=10**9)
    p_inspect.add_argument("--sort", choices=["line", "args"], default="line")

    def add_common_flags(p: argparse.ArgumentParser) -> None:
        p.add_argument("--dry-run", action="store_true")
        p.add_argument("--force", action="store_true")
        p.add_argument("--no-check", action="store_true")
        p.add_argument("--allow-errors", action="store_true")
        p.add_argument("--no-move", action="store_true")
        p.add_argument("--format", action="store_true")

    p_ext = sub.add_parser("extract", help="Extract a single line range into a new module")
    p_ext.add_argument("file")
    p_ext.add_argument("start", type=int)
    p_ext.add_argument("end", type=int)
    p_ext.add_argument("name")
    p_ext.add_argument("-o", "--out", default=None)
    add_common_flags(p_ext)

    p_batch = sub.add_parser("batch", help="Extract multiple disjoint ranges from a JSON plan")
    p_batch.add_argument("file")
    p_batch.add_argument("plan")
    add_common_flags(p_batch)

    args = parser.parse_args()

    if args.cmd == "inspect":
        run_inspect(args.file, args.min_lines, args.max_args, args.sort)
        return

    opts = Options(
        dry_run=args.dry_run,
        force=args.force,
        check=not args.no_check,
        allow_errors=args.allow_errors,
        move=not args.no_move,
        format=args.format,
    )

    if args.cmd == "extract":
        run_extract(args.file, [Spec(args.start, args.end, args.name, args.out)], opts)
    elif args.cmd == "batch":
        try:
            raw = json.loads(Path(args.plan).read_text(encoding="utf-8"))
            specs = [Spec(int(x["start"]), int(x["end"]), str(x["name"]), x.get("out")) for x in raw]
        except Exception as exc:
            fail(f"could not read plan {args.plan}: {exc}")
        run_extract(args.file, specs, opts)


if __name__ == "__main__":
    main()