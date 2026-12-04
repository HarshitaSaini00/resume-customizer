"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText, Loader2 } from "lucide-react";
import { exportResumeFile, formatResumeAsPlainText } from "@/lib/api";
import type { ExportFormat, TailoredResumeResult } from "@/types/resume";

interface TailoredPreviewProps {
  result: TailoredResumeResult;
  modelUsed: string;
  onExportError: (message: string) => void;
}

export function TailoredPreview({ result, modelUsed, onExportError }: TailoredPreviewProps) {
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [copied, setCopied] = useState(false);

  const handleExport = async (format: ExportFormat) => {
    setExportingFormat(format);
    try {
      const { blob, filename } = await exportResumeFile(result, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      onExportError(error instanceof Error ? error.message : "Failed to download file.");
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatResumeAsPlainText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onExportError("Clipboard permission was denied. Use one of the download buttons instead.");
    }
  };

  const exportButtons: { format: ExportFormat; label: string }[] = [
    { format: "pdf", label: "PDF" },
    { format: "docx", label: "DOCX" },
    { format: "txt", label: "TXT" },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-semibold text-slate-900">Tailored Resume Preview</h2>
          <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
            {modelUsed}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Text
              </>
            )}
          </button>

          {exportButtons.map(({ format, label }) => {
            const isBusy = exportingFormat === format;
            return (
              <button
                key={format}
                type="button"
                onClick={() => handleExport(format)}
                disabled={exportingFormat !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Body */}
      <article className="space-y-6 p-6 sm:p-8">
        <header className="border-b border-slate-200 pb-4">
          <h3 className="text-2xl font-bold tracking-tight text-slate-900">
            {result.candidate_name}
          </h3>
          {result.contact_line && (
            <p className="mt-1 text-sm text-slate-600">{result.contact_line}</p>
          )}
        </header>

        <section>
          <h4 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
            Professional Summary
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{result.tailored_summary}</p>
        </section>

        {(result.matched_skills.length > 0 || result.additional_skills.length > 0) && (
          <section className="space-y-2.5">
            <h4 className="text-xs font-bold tracking-wider text-blue-700 uppercase">Skills</h4>

            {result.matched_skills.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">
                  Role-Aligned Skills (Matched to JD)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matched_skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 ring-1 ring-blue-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {result.additional_skills.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">Additional Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.additional_skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {result.experience.length > 0 && (
          <section className="space-y-4">
            <h4 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
              Experience
            </h4>
            <div className="space-y-4">
              {result.experience.map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.role} <span className="font-normal text-slate-500">at</span>{" "}
                      {item.company}
                    </p>
                    {item.period && (
                      <span className="text-xs font-medium text-slate-500">{item.period}</span>
                    )}
                  </div>
                  <ul className="space-y-1.5 pl-4 text-sm leading-relaxed text-slate-700 list-disc">
                    {item.bullets.map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {result.projects_or_certifications.length > 0 && (
          <section>
            <h4 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
              Projects & Certifications
            </h4>
            <ul className="mt-2 space-y-1.5 pl-4 text-sm text-slate-700 list-disc">
              {result.projects_or_certifications.map((entry, idx) => (
                <li key={idx}>{entry}</li>
              ))}
            </ul>
          </section>
        )}

        {result.education.length > 0 && (
          <section>
            <h4 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
              Education
            </h4>
            <ul className="mt-2 space-y-1.5 pl-4 text-sm text-slate-700 list-disc">
              {result.education.map((edu, idx) => (
                <li key={idx}>{edu}</li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
