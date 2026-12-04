"use client";

import { AlertTriangle, CheckCircle2, Sparkles, TrendingUp } from "lucide-react";
import type { KeywordSuggestion, MatchAnalysis } from "@/types/resume";

interface ScoreCardsProps {
  analysis: MatchAnalysis;
  missingKeywords: KeywordSuggestion[];
}

export function ScoreCards({ analysis, missingKeywords }: ScoreCardsProps) {
  const delta = analysis.tailored_match_score - analysis.original_match_score;
  const deltaLabel = delta >= 0 ? `+${delta}%` : `${delta}%`;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Match Score Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              JD Match Score
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              {deltaLabel} lift
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">
              {analysis.tailored_match_score}%
            </span>
            <span className="text-sm text-slate-500">
              from {analysis.original_match_score}% original
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, analysis.tailored_match_score))}%` }}
            />
          </div>
        </div>

        {/* ATS Score Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ATS Readiness
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {analysis.ats_score >= 85
                ? "Strong"
                : analysis.ats_score >= 70
                  ? "Good"
                  : "Needs review"}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{analysis.ats_score}%</span>
            <span className="text-sm text-slate-500">parseability & structure</span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, analysis.ats_score))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Key Improvements & ATS Feedback */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Key Improvements Made
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
            {analysis.key_improvements.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ATS Notes
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
            {analysis.ats_feedback.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Missing Keywords */}
      {missingKeywords.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Missing JD Keywords to Consider
          </h3>
          <p className="mt-1 text-xs text-amber-800">
            Add these only if they accurately reflect your hands-on experience:
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {missingKeywords.map((kw, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-amber-200/80 bg-white px-3 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{kw.keyword}</span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                    {kw.where_to_add}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{kw.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
