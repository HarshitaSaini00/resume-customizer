"""Resume validation and text extraction for PDF and DOCX uploads."""

from io import BytesIO
from pathlib import Path

import pdfplumber
from docx import Document

ALLOWED_EXTENSIONS = {".pdf", ".docx"}
MIN_EXTRACTED_CHARS = 50


class ResumeParseError(Exception):
    """Raised when an uploaded resume cannot be validated or parsed."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def _extract_pdf_text(content: bytes) -> str:
    """Extract text page-by-page from a PDF byte payload."""
    try:
        with pdfplumber.open(BytesIO(content)) as pdf:
            pages_text = [page.extract_text() or "" for page in pdf.pages]
    except Exception as exc:
        raise ResumeParseError(
            400,
            "Could not read the PDF file. Please make sure it is a valid, unencrypted PDF.",
        ) from exc

    return "\n\n".join(part.strip() for part in pages_text if part.strip())


def _extract_docx_text(content: bytes) -> str:
    """Extract paragraph and table text from a DOCX byte payload."""
    try:
        doc = Document(BytesIO(content))
    except Exception as exc:
        raise ResumeParseError(
            400,
            "Could not read the DOCX file. Please verify it is a valid Word document.",
        ) from exc

    chunks: list[str] = [p.text.strip() for p in doc.paragraphs if p.text.strip()]

    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                chunks.append(" | ".join(dict.fromkeys(row_cells)))

    return "\n".join(chunks)


def validate_and_extract_resume(filename: str | None, content: bytes, max_bytes: int) -> str:
    """Validate upload metadata and return extracted plain text from PDF or DOCX."""
    if not filename:
        raise ResumeParseError(400, "Please upload a resume file.")

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ResumeParseError(
            400,
            f"Unsupported file type '{ext or 'unknown'}'. Please upload a PDF or DOCX resume.",
        )

    if not content:
        raise ResumeParseError(400, "The uploaded file is empty.")

    if len(content) > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise ResumeParseError(
            413,
            f"File exceeds the {max_mb} MB limit. Please upload a smaller resume.",
        )

    extracted = _extract_pdf_text(content) if ext == ".pdf" else _extract_docx_text(content)
    cleaned = "\n".join(line.rstrip() for line in extracted.splitlines()).strip()

    if len(cleaned) < MIN_EXTRACTED_CHARS:
        raise ResumeParseError(
            422,
            "Could not extract enough readable text from this file. "
            "If this is a scanned or image-only PDF, please upload a text-based PDF or DOCX.",
        )

    return cleaned
