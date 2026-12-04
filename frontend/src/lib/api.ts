import type { CustomizeResponse, ExportFormat, TailoredResumeResult } from "@/types/resume";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: unknown };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // Fall through to status text
  }
  return `Request failed with status ${response.status}.`;
}

export async function customizeResume(
  jobDescription: string,
  file: File
): Promise<CustomizeResponse> {
  const formData = new FormData();
  formData.append("job_description", jobDescription);
  formData.append("resume", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/customize`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      `Unable to reach the backend API at ${API_BASE_URL}. Please check that the server is running.`
    );
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as CustomizeResponse;
}

export async function exportResumeFile(
  result: TailoredResumeResult,
  format: ExportFormat
): Promise<{ blob: Blob; filename: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format, result }),
    });
  } catch {
    throw new Error("Unable to reach the export service. Please check your connection.");
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match?.[1] || `tailored_resume.${format}`;

  return {
    blob: await response.blob(),
    filename,
  };
}

export function formatResumeAsPlainText(result: TailoredResumeResult): string {
  const lines: string[] = [
    result.candidate_name,
    result.contact_line,
    "",
    "PROFESSIONAL SUMMARY",
    result.tailored_summary,
    "",
    "SKILLS",
  ];

  if (result.matched_skills.length > 0) {
    lines.push(`Role-Aligned Skills: ${result.matched_skills.join(", ")}`);
  }
  if (result.additional_skills.length > 0) {
    lines.push(`Additional Skills: ${result.additional_skills.join(", ")}`);
  }

  if (result.experience.length > 0) {
    lines.push("", "EXPERIENCE");
    for (const item of result.experience) {
      lines.push(`${item.role} | ${item.company} (${item.period})`);
      for (const bullet of item.bullets) {
        lines.push(`  - ${bullet}`);
      }
      lines.push("");
    }
  }

  if (result.projects_or_certifications.length > 0) {
    lines.push("PROJECTS & CERTIFICATIONS");
    for (const entry of result.projects_or_certifications) {
      lines.push(`  - ${entry}`);
    }
    lines.push("");
  }

  if (result.education.length > 0) {
    lines.push("EDUCATION");
    for (const edu of result.education) {
      lines.push(`  - ${edu}`);
    }
  }

  return lines.join("\n").trim();
}
