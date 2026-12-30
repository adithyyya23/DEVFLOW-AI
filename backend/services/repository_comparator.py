
from pathlib import Path
from importlib import import_module
import inspect


def get_analyzer(module_name, possible_names, keyword):
    """Find an analyzer without requiring one exact function name."""
    try:
        module = import_module(f"services.{module_name}")
    except Exception as error:
        return None, str(error)

    for name in possible_names:
        function = getattr(module, name, None)
        if callable(function):
            return function, None

    for name, function in inspect.getmembers(module, inspect.isfunction):
        if (
            keyword in name.lower()
            and function.__module__ == module.__name__
        ):
            return function, None

    return None, f"No {keyword} analyzer function found."


def safe_run(analyzer, repository_path):
    if analyzer is None:
        return {
            "success": False,
            "error": "Analyzer is unavailable."
        }

    try:
        result = analyzer(repository_path)

        if isinstance(result, dict):
            return result

        return {"success": True, "result": result}

    except Exception as error:
        return {
            "success": False,
            "error": str(error)
        }


def numeric_value(report, key):
    try:
        return float(report.get(key, 0))
    except (TypeError, ValueError):
        return 0


def compare_values(first, second, key):
    first_value = numeric_value(first, key)
    second_value = numeric_value(second, key)
    difference = second_value - first_value

    if difference > 0:
        status = "increased"
    elif difference < 0:
        status = "decreased"
    else:
        status = "unchanged"

    return {
        "repository_a": first_value,
        "repository_b": second_value,
        "difference": difference,
        "status": status
    }


def get_file_set(repository_path):
    ignored = {
        ".git", "__pycache__", "node_modules",
        ".venv", "venv", "dist", "build"
    }

    root = Path(repository_path).resolve()

    if not root.is_dir():
        raise ValueError(
            f"Repository does not exist: {repository_path}"
        )

    files = set()

    for path in root.rglob("*"):
        if not path.is_file():
            continue

        relative = path.relative_to(root)

        if any(part in ignored for part in relative.parts):
            continue

        files.add(relative.as_posix())

    return files


def get_dependency_names(report):
    dependencies = report.get("dependencies", [])
    names = set()

    if isinstance(dependencies, dict):
        dependencies = list(dependencies.values())

    if not isinstance(dependencies, (list, tuple, set)):
        return names

    for dependency in dependencies:
        if isinstance(dependency, str):
            names.add(dependency.lower())

        elif isinstance(dependency, dict):
            name = (
                dependency.get("name")
                or dependency.get("package")
                or dependency.get("dependency")
            )

            if name:
                names.add(str(name).lower())

    return names


def compare_repositories(repository_a, repository_b):
    path_a = str(Path(repository_a).resolve())
    path_b = str(Path(repository_b).resolve())

    if not Path(path_a).is_dir():
        raise ValueError("Repository A does not exist.")

    if not Path(path_b).is_dir():
        raise ValueError("Repository B does not exist.")

    # Discover existing analyzer functions.
    analyzer_configs = {
        "overview": (
            "repository_analyzer",
            ["analyze_repository"],
            "repository"
        ),
        "quality": (
            "code_quality_analyzer",
            ["analyze_code_quality"],
            "quality"
        ),
        "dependencies": (
            "dependency_analyzer",
            ["analyze_dependencies", "analyze_dependency"],
            "depend"
        ),
        "bugs": (
            "bug_detector",
            [
                "detect_bugs",
                "analyze_bugs",
                "detect_code_bugs",
                "analyze_code_bugs",
                "detect_repository_bugs"
            ],
            "bug"
        ),
        "security": (
            "security_analyzer",
            ["analyze_security", "scan_security"],
            "security"
        )
    }

    analyzers = {}

    for key, config in analyzer_configs.items():
        analyzers[key], _ = get_analyzer(*config)

    # Analyze both repositories.
    reports = {}

    for repository_name, repository_path in (
        ("a", path_a),
        ("b", path_b)
    ):
        reports[repository_name] = {
            key: safe_run(analyzer, repository_path)
            for key, analyzer in analyzers.items()
        }

    a = reports["a"]
    b = reports["b"]

    # Compare repository structure.
    files_a = get_file_set(path_a)
    files_b = get_file_set(path_b)

    added_files = sorted(files_b - files_a)
    removed_files = sorted(files_a - files_b)
    common_files = sorted(files_a & files_b)

    # Compare dependencies.
    dependencies_a = get_dependency_names(a["dependencies"])
    dependencies_b = get_dependency_names(b["dependencies"])

    added_dependencies = sorted(
        dependencies_b - dependencies_a
    )
    removed_dependencies = sorted(
        dependencies_a - dependencies_b
    )

    # Compare metrics.
    metrics = {
        "total_files": compare_values(
            a["overview"], b["overview"], "total_files"
        ),
        "code_quality_issues": compare_values(
            a["quality"], b["quality"], "total_issues"
        ),
        "dependencies": compare_values(
            a["dependencies"], b["dependencies"],
            "total_dependencies"
        ),
        "bugs": compare_values(
            a["bugs"], b["bugs"], "total_bugs"
        ),
        "security_vulnerabilities": compare_values(
            a["security"], b["security"],
            "total_vulnerabilities"
        )
    }

    return {
        "success": True,

        "repository_a": {
            "path": path_a,
            "name": Path(path_a).name
        },

        "repository_b": {
            "path": path_b,
            "name": Path(path_b).name
        },

        "metrics": metrics,

        "file_comparison": {
            "repository_a_files": len(files_a),
            "repository_b_files": len(files_b),
            "common_files": len(common_files),
            "added_files": added_files,
            "removed_files": removed_files
        },

        "dependency_comparison": {
            "added": added_dependencies,
            "removed": removed_dependencies
        },

        "analyzer_status": {
            "repository_a": {
                key: report.get("success", True)
                for key, report in a.items()
            },
            "repository_b": {
                key: report.get("success", True)
                for key, report in b.items()
            }
        }
    }
