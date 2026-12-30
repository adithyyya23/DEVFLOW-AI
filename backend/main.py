
import shutil
import tempfile
import traceback
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from services.archive_handler import extract_repository
from services.repository_analyzer import analyze_repository
from services.code_quality_analyzer import analyze_code_quality
from services.gemini_service import generate_ai_response
from services.repository_ai_analyzer import analyze_repository_with_ai
from services.dependency_analyzer import analyze_dependencies
from services.bug_detector import analyze_bugs
from services.security_analyzer import analyze_security
from services.developer_chat import chat_with_repository
from services.report_generator import generate_repository_report
from services.repository_comparator import compare_repositories


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="DEVFLOW AI",
    description="Your Intelligent Developer Workspace",
    version="1.0.0"
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class CodeExplanationRequest(BaseModel):
    file: str
    line: int
    severity: str
    rule: str
    message: str
    code_snippet: str = Field(default="", max_length=12000)


class DeveloperChatRequest(BaseModel):
    repository_path: str
    question: str = Field(..., min_length=1, max_length=4000)


# --------------------------------------------------
# HOME ROUTE
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to DEVFLOW AI",
        "status": "Backend is running successfully",
        "version": "1.0.0"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "project": "DEVFLOW AI"
    }


# --------------------------------------------------
# LOCAL REPOSITORY ANALYSIS
# --------------------------------------------------

@app.get("/api/repository/analyze")
def repository_analysis(repository_path: str):

    try:
        result = analyze_repository(repository_path)

        return {
            "success": True,
            "analysis": result
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("Repository analysis error:")
        traceback.print_exc()

        raise HTTPException(status_code=500, detail=str(error))


# --------------------------------------------------
# ZIP REPOSITORY UPLOAD AND ANALYSIS
# --------------------------------------------------

@app.post("/api/repository/upload")
async def upload_repository(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".zip"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a ZIP file."
        )

    temp_path = None
    extracted_path = None
    upload_successful = False

    try:
        repository_name = Path(file.filename).stem

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".zip"
        ) as temp_file:

            temp_path = Path(temp_file.name)
            total_size = 0

            while chunk := await file.read(1024 * 1024):

                total_size += len(chunk)

                if total_size > 50 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="ZIP file exceeds the 50 MB limit."
                    )

                temp_file.write(chunk)

        extracted_path = extract_repository(str(temp_path))

        analysis = analyze_repository(
            extracted_path,
            repository_name=repository_name
        )

        quality_report = analyze_code_quality(extracted_path)

        upload_successful = True

        return {
            "success": True,
            "message": "Repository uploaded and analyzed successfully.",
            "repository_path": str(Path(extracted_path).resolve()),
            "analysis": analysis,
            "quality_report": quality_report
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        print("ZIP repository upload error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="Repository upload or analysis failed."
        )

    finally:

        # Temporary ZIP is always removed.
        if temp_path and temp_path.exists():
            temp_path.unlink()

        # Preserve successfully analyzed repositories.
        # Remove extracted folders only when upload/analysis fails.
        if extracted_path and not upload_successful:
            shutil.rmtree(extracted_path, ignore_errors=True)

        await file.close()


# --------------------------------------------------
# GEMINI AI CODE EXPLANATION
# --------------------------------------------------

@app.post("/api/ai/explain")
def explain_code_issue(request: CodeExplanationRequest):

    prompt = f"""
You are DEVFLOW AI, an expert software engineer and code reviewer.

Analyze the following code quality finding.

File: {request.file}
Line: {request.line}
Severity: {request.severity}
Rule: {request.rule}
Detected Issue: {request.message}

Code Snippet:
{request.code_snippet or "No code snippet was provided."}

Provide a clear, practical explanation using these sections:

1. WHY THIS ISSUE OCCURS
2. IMPACT
3. HOW TO FIX IT
4. IMPROVED CODE
5. BEST PRACTICES

Give technically accurate and beginner-friendly explanations.
Do not invent missing application logic.
"""

    try:
        explanation = generate_ai_response(prompt)

        return {
            "success": True,
            "file": request.file,
            "line": request.line,
            "explanation": explanation
        }

    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))

    except RuntimeError as error:
        print("Gemini code explanation error:")
        traceback.print_exc()

        raise HTTPException(status_code=502, detail=str(error))


# --------------------------------------------------
# AI REPOSITORY UNDERSTANDING
# --------------------------------------------------

@app.get("/api/repository/ai-understanding")
def ai_repository_understanding(repository_path: str):

    try:
        report = analyze_repository_with_ai(repository_path)

        return {
            "success": True,
            "message": "AI repository understanding completed successfully.",
            "report": report
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except RuntimeError as error:
        print("Gemini AI service error:")
        traceback.print_exc()

        raise HTTPException(status_code=502, detail=str(error))

    except Exception as error:
        print("Unexpected AI repository analysis error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"AI repository analysis failed: {str(error)}"
        )


# --------------------------------------------------
# DEPENDENCY ANALYSIS
# --------------------------------------------------

@app.get("/api/repository/dependencies")
def repository_dependency_analysis(repository_path: str):

    try:
        result = analyze_dependencies(repository_path)

        return {
            "success": True,
            "message": "Dependency analysis completed successfully.",
            "dependency_report": result
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("Dependency analysis error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Dependency analysis failed: {str(error)}"
        )


# --------------------------------------------------
# INTELLIGENT BUG DETECTION
# --------------------------------------------------

@app.get("/api/repository/bugs")
def detect_repository_bugs(repository_path: str):

    try:
        return analyze_bugs(repository_path)

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("Bug detection error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Bug detection failed: {str(error)}"
        )


# --------------------------------------------------
# SECURITY VULNERABILITY ANALYSIS
# --------------------------------------------------

@app.get("/api/repository/security")
def analyze_repository_security(repository_path: str):

    try:
        return analyze_security(repository_path)

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("Security analysis error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Security analysis failed: {str(error)}"
        )


# --------------------------------------------------
# DEVELOPER AI CHAT ASSISTANT
# --------------------------------------------------

@app.post("/api/repository/chat")
def developer_repository_chat(request: DeveloperChatRequest):

    try:
        return chat_with_repository(
            repository_path=request.repository_path,
            question=request.question
        )

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except RuntimeError as error:
        print("Developer chat Gemini error:")
        traceback.print_exc()

        raise HTTPException(status_code=502, detail=str(error))

    except Exception as error:
        print("Developer chat error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Developer AI Chat failed: {str(error)}"
        )


# --------------------------------------------------
# REPOSITORY INTELLIGENCE REPORT
# --------------------------------------------------

@app.get("/api/repository/report")
def repository_intelligence_report(repository_path: str):

    try:
        return generate_repository_report(repository_path)

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("Report generation error:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Report generation failed: {str(error)}"
        )
@app.get("/api/repository/compare")
def compare_repository_endpoint(
    repository_a: str,
    repository_b: str
):
    try:
        result = compare_repositories(
            repository_a,
            repository_b
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )