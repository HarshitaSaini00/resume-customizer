export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  bullets: string[];
}

export interface KeywordSuggestion {
  keyword: string;
  reason: string;
  where_to_add: string;
}

export interface MatchAnalysis {
  original_match_score: number;
  tailored_match_score: number;
  ats_score: number;
  ats_feedback: string[];
  key_improvements: string[];
}

export interface TailoredResumeResult {
  candidate_name: string;
  contact_line: string;
  tailored_summary: string;
  matched_skills: string[];
  additional_skills: string[];
  experience: ExperienceItem[];
  education: string[];
  projects_or_certifications: string[];
  missing_keywords: KeywordSuggestion[];
  match_analysis: MatchAnalysis;
}

export interface CustomizeResponse {
  filename: string;
  file_size_bytes: number;
  extracted_char_count: number;
  model_used: string;
  result: TailoredResumeResult;
}

export type ExportFormat = "pdf" | "docx" | "txt";
