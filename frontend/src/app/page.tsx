"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Briefcase,
  FileCheck2,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ScoreCards } from "@/components/ScoreCards";
import { TailoredPreview } from "@/components/TailoredPreview";
import { UploadDropzone } from "@/components/UploadDropzone";
import { customizeResume } from "@/lib/api";
import type { CustomizeResponse } from "@/types/resume";

const MIN_JD_LENGTH = 50;

const SAMPLE_JD = `Full Stack Engineer (Next.js + Python)
We are looking for a Full Stack Developer to build AI-powered web products end to end.
Responsibilities:
- Build responsive, accessible UIs using React, Next.js (App Router), TypeScript, and Tailwind CSS.
- Design and maintain scalable REST APIs in Python (FastAPI or Flask).
- Integrate LLM APIs (Gemini, OpenAI, or Groq) with thoughtful prompt engineering and structured outputs.
- Handle file uploads (PDF/DOCX parsing), validation, error handling, and cloud deployments (Vercel, Render, Railway).
Requirements:
- 2+ years of experience with React/Next.js and Python backend services.
- Strong understanding of RESTful API design, CORS, environment configuration, and clean code practices.`;

export default function HomePage() {
  const [jobDescription, setJobDescription] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<CustomizeResponse | null>(null);

  const trimmedJd = jobDescription.trim();
  const isJdValid = trimmedJd.length >= MIN_JD_LENGTH;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!trimmedJd) {
      setError("Please paste the target Job Description before customizing.");
      return;
    }
    if (!isJdValid) {
      setError(
        `Job Description must be at least ${MIN_JD_LENGTH} characters (currently ${trimmedJd.length}).`
      );
      return;
    }
    if (!resumeFile) {
      setError("Please upload your resume as a PDF or DOCX file.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await customizeResume(trimmedJd, resumeFile);
      setResponse(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong while customizing your resume."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Resume Customizer
              </h1>
              <p className="text-xs text-slate-500">
                Tailor your PDF/DOCX resume to any Job Description with Gemini AI
              </p>
            </div>
          </div>

          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Match &amp; ATS Scoring
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Inputs */}
          <section className="lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="job-description"
                    className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"
                  >
                    <Briefcase className="h-4 w-4 text-blue-600" />
                    1. Target Job Description
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setJobDescription(SAMPLE_JD);
                      setError(null);
                    }}
                    disabled={isLoading}
                    className="text-xs font-medium text-blue-600 transition hover:text-blue-800 disabled:opacity-50"
                  >
                    Load sample JD
                  </button>
                </div>

                <textarea
                  id="job-description"
                  rows={9}
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={isLoading}
                  placeholder="Paste the full job description here (role responsibilities, required skills, qualifications)..."
                  className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:bg-slate-50"
                />

                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span
                    className={
                      trimmedJd.length === 0
                        ? "text-slate-400"
                        : isJdValid
                          ? "text-emerald-600"
                          : "text-amber-600"
                    }
                  >
                    {trimmedJd.length === 0
                      ? `Minimum ${MIN_JD_LENGTH} characters`
                      : isJdValid
                        ? "JD length looks good"
                        : `${MIN_JD_LENGTH - trimmedJd.length} more characters needed`}
                  </span>
                  <span className="text-slate-400">{trimmedJd.length} chars</span>
                </div>
              </div>

              <div>
                <label className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <FileCheck2 className="h-4 w-4 text-blue-600" />
                  2. Upload Current Resume
                </label>
                <UploadDropzone
                  file={resumeFile}
                  onFileSelect={setResumeFile}
                  onValidationError={setError}
                  disabled={isLoading}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:ring-2 focus:ring-blue-500/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing JD &amp; Tailoring Resume...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Customize Resume with AI
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Right Column: Output */}
          <section className="lg:col-span-7">
            {response ? (
              <div className="space-y-6">
                <ScoreCards
                  analysis={response.result.match_analysis}
                  missingKeywords={response.result.missing_keywords}
                />
                <TailoredPreview
                  result={response.result}
                  modelUsed={response.model_used}
                  onExportError={setError}
                />
              </div>
            ) : (
              <div className="flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  Your tailored resume will appear here
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                  Paste a Job Description and upload your PDF or DOCX resume on the left. We will
                  rewrite your summary, prioritize matching skills, reorder experience bullets, and
                  calculate your JD Match &amp; ATS scores.
                </p>

                <div className="mt-6 grid w-full max-w-md gap-3 text-left sm:grid-cols-3">
                  {[
                    { step: "01", label: "Parse PDF/DOCX", desc: "Extracts clean resume text" },
                    { step: "02", label: "Gemini Tailoring", desc: "Aligns bullets & keywords" },
                    { step: "03", label: "Export Anywhere", desc: "Download PDF, DOCX, TXT" },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <span className="text-[11px] font-bold text-blue-600">{item.step}</span>
                      <p className="mt-0.5 text-xs font-semibold text-slate-800">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
