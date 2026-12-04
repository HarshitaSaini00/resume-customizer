"""Pydantic schemas for resume customization, scoring, and file export."""

from typing import Literal
from pydantic import BaseModel, Field


class ExperienceItem(BaseModel):
    """A single work experience entry in the tailored resume."""

    role: str = Field(description="Job title from the candidate's resume.")
    company: str = Field(description="Company or organization name.")
    period: str = Field(description="Employment dates or duration as shown in the resume.")
    bullets: list[str] = Field(
        description=(
            "Achievement-oriented bullet points reordered and rephrased to align with the JD "
            "without inventing any facts, tools, or metrics."
        )
    )


class KeywordSuggestion(BaseModel):
    """A missing JD keyword the candidate may honestly consider adding."""

    keyword: str = Field(description="Important term or skill from the JD missing from the resume.")
    reason: str = Field(description="Why this keyword matters for the target job description.")
    where_to_add: str = Field(description="Suggested resume section where it fits if applicable.")


class MatchAnalysis(BaseModel):
    """Quantitative and qualitative alignment scores between resume and JD."""

    original_match_score: int = Field(
        ge=0,
        le=100,
        description="Estimated 0-100 match percentage of the original resume against the JD.",
    )
    tailored_match_score: int = Field(
        ge=0,
        le=100,
        description="Estimated 0-100 match percentage of the tailored resume against the JD.",
    )
    ats_score: int = Field(
        ge=0,
        le=100,
        description="Estimated 0-100 ATS compatibility score for the tailored resume.",
    )
    ats_feedback: list[str] = Field(
        description="Concrete ATS readiness notes (formatting, keyword placement, clarity)."
    )
    key_improvements: list[str] = Field(
        description="Summary of the most impactful edits made when tailoring the resume."
    )


class TailoredResumeResult(BaseModel):
    """Structured output returned by the LLM and rendered in the UI."""

    candidate_name: str = Field(description="Candidate full name extracted from the resume.")
    contact_line: str = Field(
        description="Single-line contact summary (email, phone, location, LinkedIn/GitHub) from the resume."
    )
    tailored_summary: str = Field(
        description="Rewritten professional summary/objective tailored to the target JD."
    )
    matched_skills: list[str] = Field(
        description="Skills present in the candidate's resume that directly match the JD, ordered by relevance."
    )
    additional_skills: list[str] = Field(
        description="Other relevant technical or domain skills from the candidate's resume."
    )
    experience: list[ExperienceItem] = Field(
        description="Tailored work experience entries preserving factual accuracy."
    )
    education: list[str] = Field(
        description="Education entries from the resume (degree, institution, year)."
    )
    projects_or_certifications: list[str] = Field(
        default_factory=list,
        description="Notable projects, certifications, or awards present in the original resume.",
    )
    missing_keywords: list[KeywordSuggestion] = Field(
        default_factory=list,
        description="Important JD keywords absent from the resume that the candidate could add if accurate.",
    )
    match_analysis: MatchAnalysis = Field(
        description="Match percentage (before/after) and ATS compatibility assessment."
    )


class CustomizeResponse(BaseModel):
    """API response envelope for POST /api/customize."""

    filename: str
    file_size_bytes: int
    extracted_char_count: int
    model_used: str
    result: TailoredResumeResult


class ExportRequest(BaseModel):
    """Payload for exporting a tailored resume to PDF, DOCX, or TXT."""

    format: Literal["pdf", "docx", "txt"]
    result: TailoredResumeResult
