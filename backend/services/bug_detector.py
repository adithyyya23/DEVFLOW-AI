
import ast
import re
from pathlib import Path


IGNORED_DIRECTORIES = {
    ".git",
    "__pycache__",
    "node_modules",
    ".venv",
    "venv",
    "dist",
    "build"
}

SUPPORTED_EXTENSIONS = {
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx"
}

MAX_FILE_SIZE = 1 * 1024 * 1024


def get_source_files(repository_path):
    root = Path(repository_path).resolve()

    if not root.is_dir():
        raise ValueError("Repository directory does not exist.")

    for path in root.rglob("*"):
        if not path.is_file():
            continue

        if any(part in IGNORED_DIRECTORIES for part in path.parts):
            continue

        if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
            continue

        try:
            if path.stat().st_size > MAX_FILE_SIZE:
                continue
        except OSError:
            continue

        yield path


def detect_python_bugs(content, file_path):
    bugs = []

    try:
        tree = ast.parse(content, filename=str(file_path))
    except SyntaxError as error:
        return [{
            "type": "Syntax Error",
            "severity": "high",
            "line": error.lineno or 0,
            "message": error.msg,
            "file": str(file_path)
        }]

    for node in ast.walk(tree):

        # Mutable default arguments
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            defaults = node.args.defaults

            for default in defaults:
                if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                    bugs.append({
                        "type": "Mutable Default Argument",
                        "severity": "medium",
                        "line": node.lineno,
                        "message": (
                            f"Function '{node.name}' uses a mutable "
                            "default argument."
                        ),
                        "file": str(file_path)
                    })

        # Using 'is' with literals
        if isinstance(node, ast.Compare):
            for operator, comparator in zip(
                node.ops,
                node.comparators
            ):
                if isinstance(operator, (ast.Is, ast.IsNot)):
                    if isinstance(
                        comparator,
                        (ast.Constant, ast.List, ast.Dict, ast.Set)
                    ):
                        bugs.append({
                            "type": "Incorrect Identity Comparison",
                            "severity": "medium",
                            "line": node.lineno,
                            "message": (
                                "Avoid using 'is' or 'is not' "
                                "to compare literal values."
                            ),
                            "file": str(file_path)
                        })

        # Bare except
        if isinstance(node, ast.ExceptHandler):
            if node.type is None:
                bugs.append({
                    "type": "Bare Except",
                    "severity": "medium",
                    "line": node.lineno,
                    "message": (
                        "Bare except catches all exceptions. "
                        "Catch specific exceptions instead."
                    ),
                    "file": str(file_path)
                })

    return bugs


def detect_javascript_bugs(content, file_path):
    bugs = []

    patterns = [
        (
            r"(?<![=!])==(?!=)",
            "Loose Equality",
            "medium",
            "Consider using strict equality (===)."
        ),
        (
            r"\beval\s*\(",
            "Dangerous Eval Usage",
            "high",
            "eval() can execute dynamically supplied code."
        ),
        (
            r"\bdebugger\s*;",
            "Debugger Statement",
            "low",
            "Remove debugger statements before production."
        ),
        (
            r"console\.log\s*\(",
            "Console Log",
            "low",
            "Remove unnecessary console.log statements."
        )
    ]

    for pattern, bug_type, severity, message in patterns:
        for match in re.finditer(pattern, content):
            line = content.count("\n", 0, match.start()) + 1

            bugs.append({
                "type": bug_type,
                "severity": severity,
                "line": line,
                "message": message,
                "file": str(file_path)
            })

    return bugs


def analyze_bugs(repository_path):
    root = Path(repository_path).resolve()

    if not root.is_dir():
        raise ValueError("Repository directory does not exist.")

    all_bugs = []
    analyzed_files = 0
    errors = []

    for file_path in get_source_files(str(root)):
        try:
            content = file_path.read_text(
                encoding="utf-8",
                errors="replace"
            )

            analyzed_files += 1

            if file_path.suffix.lower() == ".py":
                file_bugs = detect_python_bugs(
                    content,
                    file_path.relative_to(root).as_posix()
                )
            else:
                file_bugs = detect_javascript_bugs(
                    content,
                    file_path.relative_to(root).as_posix()
                )

            all_bugs.extend(file_bugs)

        except Exception as error:
            errors.append({
                "file": str(file_path),
                "error": str(error)
            })

    severity_counts = {
        "high": 0,
        "medium": 0,
        "low": 0
    }

    for bug in all_bugs:
        severity = bug.get("severity", "low").lower()

        if severity in severity_counts:
            severity_counts[severity] += 1

    return {
        "success": True,
        "analyzed_files": analyzed_files,
        "total_bugs": len(all_bugs),
        "summary": severity_counts,
        "bugs": all_bugs,
        "errors": errors
    }


# Compatibility aliases for existing project integrations.
def detect_bugs(repository_path):
    return analyze_bugs(repository_path)


def detect_code_bugs(repository_path):
    return analyze_bugs(repository_path)


def analyze_code_bugs(repository_path):
    return analyze_bugs(repository_path)
