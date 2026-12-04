"""Unit and API tests for the Resume Customizer FastAPI backend."""

from io import BytesIO
from unittest.mock import patch

from docx import Document
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import (
    ExperienceItem,
    KeywordSuggestion,
    MatchAnalysis,
    TailoredResumeResult,
)

client = TestClient(app)


def _sample_docx_bytes() -> bytes:
    """Create a valid in-memory DOCX resume for testing."""
    doc = Document()
    doc.add_paragraph("Alex Rivera")
    doc.add_paragraph("alex@example.com | San Francisco, CA | github.com/alexrivera")
    doc.add_paragraph(
        "Full Stack Engineer with 4 years of experience building React, Next.js, and FastAPI web applications."
    )
    doc.add_paragraph("Skills: Python, FastAPI, TypeScript, React, Next.js, PostgreSQL, Docker")
    doc.add_paragraph("Experience: Software Engineer at Acme Corp (2022 - Present)")
    doc.add_paragraph("Built REST APIs with FastAPI and frontend dashboards in Next.js.")
    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()


def _sample_tailored_result() -> TailoredResumeResult:
    """Build a deterministic TailoredResumeResult fixture."""
    return TailoredResumeResult(
        candidate_name="Alex Rivera",
        contact_line="alex@example.com | San Francisco, CA | github.com/alexrivera",
        tailored_summary=(
            "Full Stack Developer experienced in Next.js App Router, FastAPI, and LLM API integration."
        ),
        matched_skills=["Next.js", "FastAPI", "Python", "TypeScript", "React"],
        additional_skills=["PostgreSQL", "Docker"],
        experience=[
            ExperienceItem(
                role="Software Engineer",
                company="Acme Corp",
                period="2022 - Present",
                bullets=[
                    "Architected responsive Next.js web interfaces backed by FastAPI REST endpoints.",
                    "Containerized Python backend services with Docker for cloud deployment.",
                ],
            )
        ],
        education=["B.S. in Computer Science, State University (2021)"],
        projects_or_certifications=["Open-source Resume Parser CLI"],
        missing_keywords=[
            KeywordSuggestion(
                keyword="Redis",
                reason="Mentioned in the JD for caching LLM responses.",
                where_to_add="Skills or Experience (if used)",
            )
        ],
        match_analysis=MatchAnalysis(
            original_match_score=68,
            tailored_match_score=86,
            ats_score=91,
            ats_feedback=[
                "Clear single-column structure and standard section headings.",
                "Strong overlap with core Next.js and FastAPI requirements.",
            ],
            key_improvements=[
                "Aligned summary to highlight full-stack Next.js and FastAPI experience.",
                "Prioritized JD-matching skills above secondary tools.",
            ],
        ),
    )


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "model" in body


def test_rejects_short_job_description() -> None:
    response = client.post(
        "/api/customize",
        data={"job_description": "Too short"},
        files={
            "resume": (
                "resume.docx",
                _sample_docx_bytes(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert response.status_code == 400
    assert "too short" in response.json()["detail"].lower()


def test_rejects_invalid_file_extension() -> None:
    response = client.post(
        "/api/customize",
        data={"job_description": "We are hiring a Full Stack Developer skilled in Next.js and FastAPI."},
        files={"resume": ("resume.txt", b"Plain text resume content", "text/plain")},
    )
    assert response.status_code == 400
    assert "unsupported file type" in response.json()["detail"].lower()


def test_customize_resume_success_with_mocked_llm() -> None:
    sample_result = _sample_tailored_result()
    with patch("app.main.customize_resume_with_gemini", return_value=sample_result):
        response = client.post(
            "/api/customize",
            data={
                "job_description": (
                    "Seeking a Full Stack Developer proficient in Next.js, TypeScript, Python, "
                    "FastAPI, and LLM API integration to build scalable web applications."
                )
            },
            files={
                "resume": (
                    "alex_resume.docx",
                    _sample_docx_bytes(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["filename"] == "alex_resume.docx"
    assert payload["result"]["candidate_name"] == "Alex Rivera"
    assert payload["result"]["match_analysis"]["tailored_match_score"] == 86


def test_export_formats() -> None:
    result_dict = _sample_tailored_result().model_dump()

    for fmt, prefix in [("txt", b"Alex Rivera"), ("docx", b"PK"), ("pdf", b"%PDF")]:
        response = client.post("/api/export", json={"format": fmt, "result": result_dict})
        assert response.status_code == 200
        assert response.content.startswith(prefix)
