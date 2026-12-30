
import ast
from pathlib import Path

IGNORED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    "dist",
    "build",
    ".next",
    ".idea",
}

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".cpp", ".c", ".cs", ".go",
    ".rs", ".php", ".rb", ".html", ".css",
    ".sql", ".sh"
}

MAX_LINE_LENGTH = 120
MAX_FILE_SIZE = 1024 * 1024


def add_issue(issues, file_name, line, severity, rule, message):
    issues.append({
        "file": file_name,
        "line": line,
        "severity": severity,
        "rule": rule,
        "message": message
    })


def analyze_file(file_path, relative_path):
    issues = []

    try:
        if file_path.stat().st_size > MAX_FILE_SIZE:
            return issues

        content = file_path.read_text(
            encoding="utf-8",
            errors="replace"
        )

        lines = content.splitlines()

        if not content.strip():
            add_issue(
                issues,
                relative_path,
                1,
                "warning",
                "EMPTY_FILE",
                "This file is empty."
            )
            return issues

        # Check individual lines
        for line_number, line in enumerate(lines, start=1):

            if len(line) > MAX_LINE_LENGTH:
                add_issue(
                    issues,
                    relative_path,
                    line_number,
                    "warning",
                    "LONG_LINE",
                    f"Line exceeds {MAX_LINE_LENGTH} characters."
                )

            if line.rstrip() != line:
                add_issue(
                    issues,
                    relative_path,
                    line_number,
                    "info",
                    "TRAILING_WHITESPACE",
                    "Remove unnecessary trailing whitespace."
                )

            stripped = line.strip()

            if "TODO" in stripped or "FIXME" in stripped:
                add_issue(
                    issues,
                    relative_path,
                    line_number,
                    "info",
                    "TODO_COMMENT",
                    "Unresolved TODO or FIXME comment found."
                )

        # Python syntax validation
        if file_path.suffix.lower() == ".py":
            try:
                ast.parse(content, filename=relative_path)

            except SyntaxError as error:
                add_issue(
                    issues,
                    relative_path,
                    error.lineno or 1,
                    "critical",
                    "PYTHON_SYNTAX_ERROR",
                    error.msg
                )

        # Basic JavaScript debugging-pattern detection
        if file_path.suffix.lower() in {".js", ".jsx", ".ts", ".tsx"}:
            for line_number, line in enumerate(lines, start=1):
                if "console.log(" in line:
                    add_issue(
                        issues,
                        relative_path,
                        line_number,
                        "info",
                        "CONSOLE_LOG",
                        "Debug console.log statement detected."
                    )

    except (OSError, UnicodeError):
        pass

    return issues


def analyze_code_quality(repository_path):
    root = Path(repository_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Repository directory does not exist.")

    all_issues = []
    analyzed_files = 0

    for current_root, directories, files in __import__("os").walk(root):

        directories[:] = [
            directory
            for directory in directories
            if directory not in IGNORED_DIRECTORIES
        ]

        for filename in files:
            file_path = Path(current_root) / filename

            if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                continue

            if file_path.is_symlink():
                continue

            relative_path = str(
                file_path.relative_to(root)
            ).replace("\\", "/")

            file_issues = analyze_file(
                file_path,
                relative_path
            )

            analyzed_files += 1
            all_issues.extend(file_issues)

    summary = {
        "critical": 0,
        "warning": 0,
        "info": 0
    }

    for issue in all_issues:
        severity = issue["severity"]
        summary[severity] += 1

    return {
        "analyzed_files": analyzed_files,
        "total_issues": len(all_issues),
        "summary": summary,
        "issues": all_issues
    }
