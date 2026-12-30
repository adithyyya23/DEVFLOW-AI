
import json
import os
import re
from pathlib import Path
import tomllib


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

DEPENDENCY_FILES = {
    "requirements.txt",
    "package.json",
    "pyproject.toml",
}

IGNORED_DIRS = {
    ".git",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    "dist",
    "build",
    ".next",
    ".idea",
    "uploads",
}

MAX_FILE_SIZE = 1_000_000


# --------------------------------------------------
# REQUIREMENTS.TXT ANALYZER
# --------------------------------------------------

def analyze_requirements(file_path):

    dependencies = []

    content = file_path.read_text(
        encoding="utf-8",
        errors="replace"
    )

    for line in content.splitlines():

        line = line.strip()

        if not line or line.startswith("#"):
            continue

        if line.startswith(("-r ", "--requirement ", "-e ", "--")):
            continue

        match = re.match(
            r"^([A-Za-z0-9_.-]+)\s*(?:==|>=|<=|~=|!=|>|<)?\s*([^\s;]+)?",
            line
        )

        if match:

            dependencies.append({
                "name": match.group(1),
                "version": match.group(2) or "Not specified",
                "source": "requirements.txt"
            })

    return dependencies


# --------------------------------------------------
# PACKAGE.JSON ANALYZER
# --------------------------------------------------

def analyze_package_json(file_path):

    data = json.loads(
        file_path.read_text(encoding="utf-8")
    )

    dependencies = []

    sections = [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies"
    ]

    for section in sections:

        packages = data.get(section, {})

        if not isinstance(packages, dict):
            continue

        for name, version in packages.items():

            dependencies.append({
                "name": name,
                "version": str(version),
                "source": section
            })

    return dependencies


# --------------------------------------------------
# PYPROJECT.TOML ANALYZER
# --------------------------------------------------

def analyze_pyproject(file_path):

    data = tomllib.loads(
        file_path.read_text(encoding="utf-8")
    )

    dependencies = []

    project = data.get("project", {})

    # Main dependencies
    for dependency in project.get("dependencies", []):

        match = re.match(
            r"^\s*([A-Za-z0-9_.-]+)\s*(.*)$",
            dependency
        )

        if match:

            dependencies.append({
                "name": match.group(1),
                "version": match.group(2).strip() or "Not specified",
                "source": "pyproject.toml"
            })

    # Optional dependencies
    optional = project.get("optional-dependencies", {})

    if isinstance(optional, dict):

        for group, packages in optional.items():

            if not isinstance(packages, list):
                continue

            for dependency in packages:

                match = re.match(
                    r"^\s*([A-Za-z0-9_.-]+)\s*(.*)$",
                    dependency
                )

                if match:

                    dependencies.append({
                        "name": match.group(1),
                        "version": match.group(2).strip() or "Not specified",
                        "source": f"optional:{group}"
                    })

    return dependencies


# --------------------------------------------------
# MAIN DEPENDENCY ANALYZER
# --------------------------------------------------

def analyze_dependencies(repository_path):

    root = Path(repository_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Invalid repository directory.")

    all_dependencies = []
    detected_files = []
    errors = []

    # Scan repository
    for current_root, dirs, files in os.walk(root):

        dirs[:] = [
            directory
            for directory in dirs
            if directory not in IGNORED_DIRS
        ]

        for filename in sorted(files):

            if filename not in DEPENDENCY_FILES:
                continue

            file_path = Path(current_root) / filename

            if file_path.is_symlink():
                continue

            relative_path = file_path.relative_to(root).as_posix()

            try:

                if file_path.stat().st_size > MAX_FILE_SIZE:

                    errors.append({
                        "file": relative_path,
                        "error": "Dependency file exceeds 1 MB."
                    })

                    continue

                if filename == "requirements.txt":
                    dependencies = analyze_requirements(file_path)

                elif filename == "package.json":
                    dependencies = analyze_package_json(file_path)

                elif filename == "pyproject.toml":
                    dependencies = analyze_pyproject(file_path)

                else:
                    dependencies = []

                detected_files.append(relative_path)

                for dependency in dependencies:
                    dependency["file"] = relative_path

                all_dependencies.extend(dependencies)

            except Exception as error:

                errors.append({
                    "file": relative_path,
                    "error": str(error)
                })

    # Remove exact duplicates
    unique_dependencies = {}

    for dependency in all_dependencies:

        key = (
            dependency["name"].lower(),
            dependency["version"],
            dependency["source"],
            dependency["file"]
        )

        unique_dependencies[key] = dependency

    result = list(unique_dependencies.values())

    # Identify technologies
    technology_names = sorted({
        dependency["name"]
        for dependency in result
    })

    return {
        "success": True,
        "total_dependencies": len(result),
        "dependency_files_found": len(detected_files),
        "detected_files": detected_files,
        "technologies_detected": technology_names,
        "dependencies": result,
        "errors": errors
    }
