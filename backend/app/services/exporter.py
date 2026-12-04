"""Export tailored resume content to TXT, DOCX, or PDF bytes."""

from io import BytesIO

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from fpdf import FPDF

from app.schemas import TailoredResumeResult

_UNICODE_REPLACEMENTS = str.maketrans(
    {
        "\u2013": "-",
        "\u2014": "--",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2022": "-",
        "\u2026": "...",
        "\u00a0": " ",
    }
)


def _latin1_safe(text: str) -> str:
    """Normalize common Unicode punctuation so core PDF Helvetica fonts render cleanly."""
    normalized = text.translate(_UNICODE_REPLACEMENTS)
    return normalized.encode("latin-1", "replace").decode("latin-1")


def build_txt(result: TailoredResumeResult) -> bytes:
    """Render the tailored resume as clean UTF-8 plain text."""
    lines: list[str] = [
        result.candidate_name,
        result.contact_line,
        "",
        "PROFESSIONAL SUMMARY",
        result.tailored_summary,
        "",
        "SKILLS",
    ]

    if result.matched_skills:
        lines.append(f"Role-Aligned Skills: {', '.join(result.matched_skills)}")
    if result.additional_skills:
        lines.append(f"Additional Skills: {', '.join(result.additional_skills)}")

    if result.experience:
        lines.extend(["", "EXPERIENCE"])
        for item in result.experience:
            lines.append(f"{item.role} | {item.company} ({item.period})")
            for bullet in item.bullets:
                lines.append(f"  - {bullet}")
            lines.append("")

    if result.projects_or_certifications:
        lines.extend(["PROJECTS & CERTIFICATIONS"])
        for entry in result.projects_or_certifications:
            lines.append(f"  - {entry}")
        lines.append("")

    if result.education:
        lines.extend(["EDUCATION"])
        for edu in result.education:
            lines.append(f"  - {edu}")

    return "\n".join(lines).strip().encode("utf-8")


def build_docx(result: TailoredResumeResult) -> bytes:
    """Render the tailored resume as a cleanly formatted DOCX document."""
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.65)
        section.bottom_margin = Inches(0.65)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)

    name_para = doc.add_paragraph()
    name_para.paragraph_format.space_after = Pt(2)
    name_run = name_para.add_run(result.candidate_name)
    name_run.bold = True
    name_run.font.size = Pt(18)
    name_run.font.color.rgb = RGBColor(15, 23, 42)

    if result.contact_line:
        contact_para = doc.add_paragraph()
        contact_para.paragraph_format.space_after = Pt(10)
        contact_run = contact_para.add_run(result.contact_line)
        contact_run.font.size = Pt(9.5)
        contact_run.font.color.rgb = RGBColor(71, 85, 105)

    def add_section_heading(title: str) -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(title)
        run.bold = True
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(30, 64, 175)

    add_section_heading("PROFESSIONAL SUMMARY")
    summary_p = doc.add_paragraph(result.tailored_summary)
    summary_p.paragraph_format.space_after = Pt(6)

    if result.matched_skills or result.additional_skills:
        add_section_heading("SKILLS")
        if result.matched_skills:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            lead = p.add_run("Role-Aligned: ")
            lead.bold = True
            p.add_run(", ".join(result.matched_skills))
        if result.additional_skills:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            lead = p.add_run("Additional: ")
            lead.bold = True
            p.add_run(", ".join(result.additional_skills))

    if result.experience:
        add_section_heading("EXPERIENCE")
        for item in result.experience:
            header = doc.add_paragraph()
            header.paragraph_format.space_before = Pt(4)
            header.paragraph_format.space_after = Pt(2)
            role_run = header.add_run(f"{item.role} - {item.company}")
            role_run.bold = True
            if item.period:
                period_run = header.add_run(f"  ({item.period})")
                period_run.font.color.rgb = RGBColor(100, 116, 139)

            for bullet in item.bullets:
                bp = doc.add_paragraph(bullet, style="List Bullet")
                bp.paragraph_format.space_after = Pt(2)

    if result.projects_or_certifications:
        add_section_heading("PROJECTS & CERTIFICATIONS")
        for entry in result.projects_or_certifications:
            bp = doc.add_paragraph(entry, style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)

    if result.education:
        add_section_heading("EDUCATION")
        for edu in result.education:
            bp = doc.add_paragraph(edu, style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)

    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()


def build_pdf(result: TailoredResumeResult) -> bytes:
    """Render the tailored resume as an ATS-friendly single-column PDF."""
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.set_margins(16, 15, 16)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 17)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(0, 8, _latin1_safe(result.candidate_name), new_x="LMARGIN", new_y="NEXT")

    if result.contact_line:
        pdf.set_font("Helvetica", "", 9.5)
        pdf.set_text_color(71, 85, 105)
        pdf.multi_cell(0, 5, _latin1_safe(result.contact_line))

    def section_heading(title: str) -> None:
        pdf.ln(3)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_text_color(30, 64, 175)
        pdf.cell(0, 6, _latin1_safe(title), new_x="LMARGIN", new_y="NEXT")
        pdf.set_draw_color(203, 213, 225)
        pdf.line(pdf.l_margin, pdf.get_y(), pdf.w - pdf.r_margin, pdf.get_y())
        pdf.ln(2)
        pdf.set_text_color(30, 41, 59)
        pdf.set_font("Helvetica", "", 10)

    section_heading("PROFESSIONAL SUMMARY")
    pdf.multi_cell(0, 5, _latin1_safe(result.tailored_summary))

    if result.matched_skills or result.additional_skills:
        section_heading("SKILLS")
        if result.matched_skills:
            pdf.multi_cell(
                0,
                5,
                _latin1_safe(f"Role-Aligned: {', '.join(result.matched_skills)}"),
            )
        if result.additional_skills:
            pdf.multi_cell(
                0,
                5,
                _latin1_safe(f"Additional: {', '.join(result.additional_skills)}"),
            )

    if result.experience:
        section_heading("EXPERIENCE")
        for item in result.experience:
            pdf.set_font("Helvetica", "B", 10)
            header = f"{item.role} | {item.company}" + (f" ({item.period})" if item.period else "")
            pdf.multi_cell(0, 5.5, _latin1_safe(header))
            pdf.set_font("Helvetica", "", 9.5)
            for bullet in item.bullets:
                pdf.multi_cell(0, 4.8, _latin1_safe(f"- {bullet}"))
            pdf.ln(1.5)

    if result.projects_or_certifications:
        section_heading("PROJECTS & CERTIFICATIONS")
        pdf.set_font("Helvetica", "", 9.5)
        for entry in result.projects_or_certifications:
            pdf.multi_cell(0, 4.8, _latin1_safe(f"- {entry}"))

    if result.education:
        section_heading("EDUCATION")
        pdf.set_font("Helvetica", "", 9.5)
        for edu in result.education:
            pdf.multi_cell(0, 4.8, _latin1_safe(f"- {edu}"))

    return bytes(pdf.output())
