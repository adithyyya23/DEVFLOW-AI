
from datetime import datetime, timezone
from pathlib import Path

from services.repository_analyzer import analyze_repository
from services.code_quality_analyzer import analyze_code_quality
from services.dependency_analyzer import analyze_dependencies
from services.bug_detector import analyze_bugs
from services.security_analyzer import analyze_security
from services.repository_ai_analyzer import analyze_repository_with_ai


def generate_repository_report(repository_path):

    root = Path(repository_path).resolve()

    if not root.exists() or not root.is_dir():
        raise ValueError("Invalid repository directory.")

    print("Generating DEVFLOW AI repository intelligence report...")

    # Repository structure analysis
    repository = analyze_repository(str(root))

    # Code quality analysis
    quality = analyze_code_quality(str(root))

    # Dependency analysis
    dependencies = analyze_dependencies(str(root))

    # Bug detection
    bugs = analyze_bugs(str(root))

    # Security analysis
    security = analyze_security(str(root))

    # AI repository understanding
    try:
        ai_insights = analyze_repository_with_ai(str(root))
        ai_status = "completed"
    except Exception as error:
        ai_insights = {
            "error": str(error),
            "message": "AI insights could not be generated."
        }
        ai_status = "unavailable"

    report = {
        "success": True,
        "project_name": root.name,
        "generated_at": datetime.now(timezone.utc).isoformat(),

        "repository_overview": repository,

        "code_quality": quality,

        "dependencies": dependencies,

        "bug_detection": bugs,

        "security_analysis": security,

        "ai_insights": ai_insights,

        "ai_status": ai_status,

        "overall_summary": {
            "total_files": repository.get("total_files", 0),
            "total_code_issues": quality.get("total_issues", 0),
            "total_dependencies": dependencies.get("total_dependencies", 0),
            "total_bugs": bugs.get("total_bugs", 0),
            "total_security_vulnerabilities": security.get(
                "total_vulnerabilities", 0
            )
        }
    }

    return report
