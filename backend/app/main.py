"""FastAPI entry point for the Resume Customizer backend."""

import re

from fastapi import Depends, FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.schemas import CustomizeResponse, ExportRequest
from app.services.exporter import build_docx, build_pdf, build_txt
from app.services.llm import LLMServiceError, customize_resume_with_gemini
from app.services.parser import ResumeParseError, validate_and_extract_resume

settings = get_settings()

app = FastAPI(
    title="Resume Customizer API",
    description="Parse PDF/DOCX resumes and tailor them to a Job Description using Google Gemini.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _safe_filename_stem(name: str) -> str:
    """Produce a safe filename stem for downloaded resume exports."""
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", name.strip()).strip("_")
    return cleaned.lower() or "tailored_resume"


@app.get("/health")
def health_check(cfg: Settings = Depends(get_settings)) -> dict[str, object]:
    """Liveness and configuration readiness endpoint."""
    return {
        "status": "ok",
        "model": cfg.gemini_model,
        "llm_configured": bool(
            cfg.gemini_api_key and cfg.gemini_api_key != "your_gemini_api_key_here"
        ),
    }


@app.post("/api/customize", response_model=CustomizeResponse)
async def customize_resume(
    job_description: str = Form(...),
    resume: UploadFile = File(...),
    cfg: Settings = Depends(get_settings),
) -> CustomizeResponse:
    """Validate JD + resume upload, extract resume text, and tailor via Gemini."""
    jd_cleaned = job_description.strip()
    if not jd_cleaned:
        raise HTTPException(status_code=400, detail="Please paste a Job Description.")
    if len(jd_cleaned) < cfg.min_jd_length:
        raise HTTPException(
            status_code=400,
            detail=f"Job Description is too short (minimum {cfg.min_jd_length} characters).",
        )
    if len(jd_cleaned) > cfg.max_jd_length:
        raise HTTPException(
            status_code=400,
            detail=f"Job Description exceeds the {cfg.max_jd_length:,} character limit.",
        )

    file_bytes = await resume.read()

    try:
        extracted_text = validate_and_extract_resume(
            filename=resume.filename,
            content=file_bytes,
            max_bytes=cfg.max_file_size_bytes,
        )
        tailored = customize_resume_with_gemini(
            job_description=jd_cleaned,
            resume_text=extracted_text,
            settings=cfg,
        )
    except ResumeParseError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    except LLMServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    return CustomizeResponse(
        filename=resume.filename or "resume",
        file_size_bytes=len(file_bytes),
        extracted_char_count=len(extracted_text),
        model_used=cfg.gemini_model,
        result=tailored,
    )


@app.post("/api/export")
def export_resume(payload: ExportRequest) -> Response:
    """Export a tailored resume JSON payload as PDF, DOCX, or plain text."""
    stem = _safe_filename_stem(payload.result.candidate_name)

    if payload.format == "txt":
        data = build_txt(payload.result)
        media_type = "text/plain; charset=utf-8"
        filename = f"{stem}_tailored.txt"
    elif payload.format == "docx":
        data = build_docx(payload.result)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"{stem}_tailored.docx"
    else:
        data = build_pdf(payload.result)
        media_type = "application/pdf"
        filename = f"{stem}_tailored.pdf"

    return Response(
        content=data,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
