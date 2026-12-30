
import os
import re
from pathlib import Path

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".php", ".rb", ".go", ".cs"
}

IGNORED_DIRS = {
    ".git", ".venv", "venv", "node_modules",
    "__pycache__", "dist", "build", ".next",
    ".idea", "uploads"
}

MAX_FILE_SIZE = 1_000_000
MAX_FILES = 2000

SECURITY_RULES = [
    {
        "pattern": r"(?i)\beval\s*\(",
        "severity": "critical",
        "category": "Code Injection",
        "message": "Dynamic code execution using eval() detected.",
        "suggestion": "Avoid eval() and use safer alternatives."
    },
    {
        "pattern": r"(?i)\bexec\s*\(",
        "severity": "critical",
        "category": "Code Injection",
        "message": "Dynamic execution using exec() detected.",
        "suggestion": "Avoid executing dynamically generated code."
    },
    {
        "pattern": r"(?i)(api_key|secret_key|password|access_token)\s*[:=]\s*['\"][^'\"]{8,}['\"]",
        "severity": "critical",
        "category": "Hardcoded Credentials",
        "message": "Possible hardcoded credential detected.",
        "suggestion": "Store credentials in environment variables and rotate exposed secrets."
    },
    {
        "pattern": r"(?i)\bpickle\.loads?\s*\(",
        "severity": "critical",
        "category": "Unsafe Deserialization",
        "message": "Python pickle deserialization detected.",
        "suggestion": "Never deserialize untrusted data using pickle."
    },
    {
        "pattern": r"(?i)\bsubprocess\.(run|call|Popen)\s*\(",
        "severity": "warning",
        "category": "Command Execution",
        "message": "External command execution detected.",
        "suggestion": "Validate inputs carefully and avoid shell=True with untrusted data."
    },
    {
        "pattern": r"(?i)\bshell\s*=\s*True",
        "severity": "critical",
        "category": "Shell Injection Risk",
        "message": "Shell execution is explicitly enabled.",
        "suggestion": "Avoid shell=True when processing untrusted input."
    },
    {
        "pattern": r"(?i)\bcursor\.execute\s*\(\s*(f['\"]|['\"].*%s)",
        "severity": "warning",
        "category": "SQL Injection Risk",
        "message": "Potentially unsafe SQL query construction detected.",
        "suggestion": "Use parameterized SQL queries instead of string interpolation."
    },
    {
        "pattern": r"(?i)\binnerHTML\s*=",
        "severity": "warning",
        "category": "Cross-Site Scripting",
        "message": "Direct innerHTML assignment may introduce XSS vulnerabilities.",
        "suggestion": "Use textContent or sanitize untrusted HTML."
    },
    {
        "pattern": r"(?i)\bverify\s*=\s*False",
        "severity": "warning",
        "category": "TLS Verification Disabled",
        "message": "TLS certificate verification appears to be disabled.",
        "suggestion": "Enable certificate verification in production."
    },
    {
        "pattern": r"(?i)\bdebug\s*=\s*True",
        "severity": "info",
        "category": "Debug Configuration",
        "message": "Debug mode appears to be enabled.",
        "suggestion": "Disable debug mode in production."
    }
]


def analyze_security(repository_path):
    root = Path(repository_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Invalid repository directory.")

    vulnerabilities = []
    analyzed_files = 0
    errors = []

    for current_root, dirs, files in os.walk(root):
        dirs[:] = [
            directory for directory in dirs
            if directory not in IGNORED_DIRS
        ]

        for filename in sorted(files):
            file_path = Path(current_root) / filename

            if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                continue

            if file_path.is_symlink():
                continue

            if analyzed_files >= MAX_FILES:
                errors.append("Maximum security scanning limit reached.")
                break

            try:
                if file_path.stat().st_size > MAX_FILE_SIZE:
                    continue

                relative_path = file_path.relative_to(root).as_posix()

                content = file_path.read_text(
                    encoding="utf-8",
                    errors="replace"
                )

                analyzed_files += 1

                for line_number, line in enumerate(
                    content.splitlines(),
                    start=1
                ):
                    stripped_line = line.strip()

                    if (
                        stripped_line.startswith("#")
                        or stripped_line.startswith("//")
                        or stripped_line.startswith("*")
                    ):
                        continue

                    for rule in SECURITY_RULES:
                        if re.search(rule["pattern"], line):
                            vulnerabilities.append({
                                "file": relative_path,
                                "line": line_number,
                                "severity": rule["severity"],
                                "category": rule["category"],
                                "message": rule["message"],
                                "suggestion": rule["suggestion"]
                            })

            except OSError as error:
                errors.append(
                    f"Could not scan {file_path.name}: {error}"
                )

    summary = {
        "critical": sum(
            item["severity"] == "critical"
            for item in vulnerabilities
        ),
        "warning": sum(
            item["severity"] == "warning"
            for item in vulnerabilities
        ),
        "info": sum(
            item["severity"] == "info"
            for item in vulnerabilities
        )
    }

    return {
        "success": True,
        "analyzed_files": analyzed_files,
        "total_vulnerabilities": len(vulnerabilities),
        "summary": summary,
        "vulnerabilities": vulnerabilities,
        "errors": errors
    }
