
import os
from pathlib import Path
from collections import Counter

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

LANGUAGE_MAP = {
    ".py": "Python",
    ".js": "JavaScript",
    ".jsx": "React JSX",
    ".ts": "TypeScript",
    ".tsx": "React TSX",
    ".java": "Java",
    ".cpp": "C++",
    ".c": "C",
    ".cs": "C#",
    ".go": "Go",
    ".rs": "Rust",
    ".php": "PHP",
    ".rb": "Ruby",
    ".html": "HTML",
    ".css": "CSS",
    ".json": "JSON",
    ".sql": "SQL",
    ".md": "Markdown",
    ".yml": "YAML",
    ".yaml": "YAML",
    ".sh": "Shell",
}


def analyze_repository(repository_path: str, repository_name: str = None):
    root = Path(repository_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Repository directory does not exist.")

    file_count = 0
    total_size = 0
    language_counter = Counter()
    file_tree = []

    for current_root, directories, files in os.walk(root):
        directories[:] = sorted(
            directory
            for directory in directories
            if directory not in IGNORED_DIRECTORIES
        )

        for filename in sorted(files):
            file_path = Path(current_root) / filename
            relative_path = file_path.relative_to(root)

            try:
                if file_path.is_symlink():
                    continue

                file_size = file_path.stat().st_size

                file_count += 1
                total_size += file_size

                extension = file_path.suffix.lower()
                language = LANGUAGE_MAP.get(extension)

                if language:
                    language_counter[language] += 1

                file_tree.append({
                    "name": filename,
                    "path": str(relative_path).replace("\\", "/"),
                    "size": file_size,
                    "language": language or "Unknown",
                })

            except OSError:
                continue

    return {
        "repository_name": repository_name or root.name,
        "total_files": file_count,
        "total_size": total_size,
        "total_size_bytes": total_size,
        "total_size_kb": round(total_size / 1024, 2),
        "languages": dict(language_counter.most_common()),
        "files": file_tree,
    }
