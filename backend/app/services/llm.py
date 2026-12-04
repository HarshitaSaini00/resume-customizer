"""Google Gemini integration and prompt engineering for resume customization."""

from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.config import Settings
from app.schemas import TailoredResumeResult

SYSTEM_PROMPT = """You are an expert technical recruiter, career coach, and ATS resume strategist.

Your task is to tailor a candidate's resume to a target Job Description (JD) while remaining 100% truthful to the candidate's actual background.

Strict rules:
1. NEVER fabricate employers, job titles, dates, degrees, certifications, projects, tools, or quantitative metrics that are not supported by the original resume.
2. Rewrite the professional summary/objective so it speaks directly to the target JD's role, domain, and key priorities.
3. Categorize skills cleanly: put skills present in the candidate's resume that match the JD into `matched_skills` (ordered by relevance to the JD), and other legitimate resume skills into `additional_skills`.
4. For each experience entry, reorder and rephrase bullet points to emphasize responsibilities, technologies, and outcomes relevant to the JD, using strong action verbs and exact JD terminology where truthful.
5. Identify important skills/keywords from the JD that are missing from the resume and list them in `missing_keywords` with a brief reason and suggested section—never silently insert missing skills into the candidate's experience or skills list.
6. Provide realistic, well-calibrated `match_analysis`:
   - `original_match_score`: estimated alignment (0-100) of the original resume with the JD.
   - `tailored_match_score`: estimated alignment (0-100) after tailoring (realistic improvement from clearer framing and keyword alignment, without exaggerating).
   - `ats_score`: estimated ATS compatibility score (0-100) based on clarity, keyword coverage, and standard section structure.
   - `ats_feedback`: 2-4 concise, actionable ATS recommendations.
   - `key_improvements`: 3-5 concise bullets summarizing what changed and why.
7. Return output strictly matching the provided JSON schema."""


class LLMServiceError(Exception):
    """Raised when the LLM provider is misconfigured or returns an error."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def _build_user_prompt(job_description: str, resume_text: str) -> str:
    """Construct the structured prompt containing the JD and extracted resume."""
    return (
        "Analyze the following Job Description and Candidate Resume, then produce the tailored resume JSON.\n\n"
        "=== TARGET JOB DESCRIPTION ===\n"
        f"{job_description.strip()}\n\n"
        "=== CANDIDATE RESUME (EXTRACTED TEXT) ===\n"
        f"{resume_text.strip()}\n"
    )


def customize_resume_with_gemini(
    job_description: str,
    resume_text: str,
    settings: Settings,
) -> TailoredResumeResult:
    """Send the JD and parsed resume to Gemini and return a validated TailoredResumeResult."""
    if not settings.gemini_api_key or settings.gemini_api_key == "your_gemini_api_key_here":
        raise LLMServiceError(
            503,
            "LLM service is not configured. Set GEMINI_API_KEY in the backend environment.",
        )

    client = genai.Client(api_key=settings.gemini_api_key)

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=_build_user_prompt(job_description, resume_text),
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.3,
                response_mime_type="application/json",
                response_schema=TailoredResumeResult,
            ),
        )
    except APIError as exc:
        if exc.code == 429:
            raise LLMServiceError(
                429,
                "The AI service is currently rate-limited. Please wait a moment and try again.",
            ) from exc
        if exc.code in (401, 403):
            raise LLMServiceError(
                502,
                "LLM authentication failed on the server. Please check the configured GEMINI_API_KEY.",
            ) from exc
        raise LLMServiceError(
            502,
            f"LLM provider error ({exc.code}): {exc.message}",
        ) from exc
    except Exception as exc:
        raise LLMServiceError(
            502,
            "Failed to communicate with the LLM service. Please try again shortly.",
        ) from exc

    if response.parsed is not None:
        return response.parsed

    if response.text:
        try:
            return TailoredResumeResult.model_validate_json(response.text)
        except Exception as exc:
            raise LLMServiceError(
                502,
                "The LLM returned an unexpected response format. Please try again.",
            ) from exc

    raise LLMServiceError(
        502,
        "The LLM returned an empty response. Please try again.",
    )
