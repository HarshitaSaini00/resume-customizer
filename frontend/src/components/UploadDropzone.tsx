"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileText, UploadCloud, X } from "lucide-react";

const MAX_BYTES = 5 * 1024 * 1024;

interface UploadDropzoneProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  onValidationError: (message: string | null) => void;
  disabled?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(candidate: File): string | null {
  const lower = candidate.name.toLowerCase();
  if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
    return "Unsupported file type. Please upload a PDF or DOCX resume.";
  }
  if (candidate.size === 0) {
    return "The selected file is empty.";
  }
  if (candidate.size > MAX_BYTES) {
    return "File exceeds the 5 MB limit. Please upload a smaller resume.";
  }
  return null;
}

export function UploadDropzone({
  file,
  onFileSelect,
  onValidationError,
  disabled = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidate = (candidate: File | undefined) => {
    if (!candidate) return;
    const error = validateFile(candidate);
    if (error) {
      onValidationError(error);
      onFileSelect(null);
      return;
    }
    onValidationError(null);
    onFileSelect(candidate);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleCandidate(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handleCandidate(event.dataTransfer.files?.[0]);
  };

  const ext = file?.name.split(".").pop()?.toUpperCase();

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
        aria-label="Upload resume PDF or DOCX"
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{file.name}</p>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-600">
                <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-800">
                  {ext}
                </span>
                <span>{formatBytes(file.size)}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onFileSelect(null);
              onValidationError(null);
            }}
            disabled={disabled}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-100 hover:text-slate-800 disabled:opacity-50"
            title="Remove file"
            aria-label="Remove selected resume"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
            <UploadCloud className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            Drop your resume here, or <span className="text-blue-600 underline">browse</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Supports PDF and DOCX up to 5 MB</p>
        </div>
      )}
    </div>
  );
}
