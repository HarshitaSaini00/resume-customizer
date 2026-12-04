# Resume Customizer Web App

An AI-powered full-stack web application that accepts a target **Job Description (JD)** and a candidate's **PDF or DOCX resume**, analyzes both with **Google Gemini**, and generates a tailored, ATS-friendly resume with **JD Match Score**, **ATS Readiness Score**, **missing keyword suggestions**, and one-click **PDF / DOCX / TXT** downloads.

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons | Responsive UI, file upload dropzone, validation, score dashboard, document preview & downloads |
| **Backend** | Python, FastAPI, Pydantic v2, `pdfplumber`, `python-docx`, `fpdf2` | Resume parsing (PDF & DOCX), prompt engineering, structured LLM orchestration, file export |
| **LLM** | Google Gemini (`gemini-2.5-flash`) via `google-genai` SDK | Structured JSON tailoring, bullet rephrasing, keyword gap analysis, and Match/ATS scoring |
| **Hosting** | Vercel (Frontend) + Render / Railway / Google Cloud Run (Backend) | Publicly accessible decoupled deployment |

---

## LLM Provider & Model

- **Provider:** Google AI Studio (Gemini API)
- **Default Model:** `gemini-2.5-flash` (configurable via `GEMINI_MODEL`)
- **Integration Approach:** Uses the official `google-genai` Python SDK with a dedicated recruiter/ATS system prompt (`backend/app/services/llm.py`), low temperature (`0.3`) for factual consistency, and Pydantic `response_schema` (`TailoredResumeResult`) so responses are guaranteed to match the typed JSON structure.

---

## Architecture

```text
+--------------------------------------------------+
|         Next.js App Router Frontend              |
|  - Job Description textarea + validation         |
|  - PDF / DOCX drag-and-drop upload (max 5 MB)    |
|  - Match & ATS Score cards + Missing Keywords    |
|  - Tailored Resume Preview + PDF/DOCX/TXT export |
+------------------------+-------------------------+
                         |  HTTPS / REST (multipart & JSON)
                         v
+--------------------------------------------------+
|             Python FastAPI Backend               |
|  - POST /api/customize : validate, parse, tailor |
|  - POST /api/export    : generate PDF/DOCX/TXT   |
|  - GET  /health        : liveness & config check |
+------------------------+-------------------------+
                         |  google-genai SDK (JSON schema)
                         v
+--------------------------------------------------+
|           Google Gemini (gemini-2.5-flash)       |
|  - Rewrites summary & reorders/rephrases bullets |
|  - Highlights matching skills & missing keywords |
|  - Computes Match % & ATS Readiness Score        |
+--------------------------------------------------+
```

---

## Repository Structure

```text
resume-customizer/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI routes & CORS setup
│   │   ├── config.py              # Pydantic environment settings
│   │   ├── schemas.py             # Request/response & Gemini structured schemas
│   │   └── services/
│   │       ├── parser.py          # PDF (pdfplumber) & DOCX (python-docx) extraction
│   │       ├── llm.py             # System prompt & Gemini API integration
│   │       └── exporter.py        # PDF, DOCX, and TXT generation
│   ├── tests/
│   │   └── test_api.py            # FastAPI TestClient unit & export tests
│   ├── Dockerfile                 # Container image for Cloud Run / Railway
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx           # Main customizer workspace
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── UploadDropzone.tsx
│   │   │   ├── ScoreCards.tsx
│   │   │   └── TailoredPreview.tsx
│   │   ├── lib/api.ts             # Backend REST client & plain-text formatter
│   │   └── types/resume.ts        # Shared TypeScript interfaces
│   ├── package.json
│   └── .env.example
├── .env.example
├── render.yaml
└── README.md
```

---

## Local Setup & Run Instructions

### Prerequisites

- **Python 3.11+**
- **Node.js 20+** and **npm**
- A free **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Start the Backend (`backend/`)

```bash
cd backend
python -m venv .venv
# Windows (PowerShell): .venv\Scripts\Activate.ps1
# macOS/Linux:          source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit backend/.env and set GEMINI_API_KEY=<your-key>

uvicorn app.main:app --reload --port 8000
```

Verify the backend is running at `http://localhost:8000/health`.

To run backend tests:

```bash
cd backend
pytest
```

### 2. Start the Frontend (`frontend/`)

```bash
cd frontend
npm install

cp .env.example .env.local
# Default NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Cloud Deployment Guide

### Backend on Render (using `render.yaml` or manual Web Service)

1. Push this repository to GitHub.
2. In **Render**, click **New + -> Web Service** (or **Blueprint** using `render.yaml`) and connect your GitHub repo.
3. Set **Root Directory** to `backend`, **Build Command** to `pip install -r requirements.txt`, and **Start Command** to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
4. Add environment variables:
   - `GEMINI_API_KEY`: your Google AI Studio key
   - `GEMINI_MODEL`: `gemini-2.5-flash`
   - `CORS_ORIGINS`: your Vercel URL (e.g., `https://your-app.vercel.app`)
5. *(Alternative)* Build `backend/Dockerfile` for **Google Cloud Run** or **Railway**.

### Frontend on Vercel

1. In **Vercel**, import the GitHub repository and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `NEXT_PUBLIC_API_BASE_URL`: your deployed backend URL (e.g., `https://resume-customizer-api.onrender.com`)
3. Deploy, then update `CORS_ORIGINS` on the backend to match your live Vercel domain.

---

## Known Limitations & Trade-offs

- **Scanned / Image-Only PDFs:** `pdfplumber` extracts embedded text layers; image-only PDFs without OCR will return a helpful `422` validation message asking for a text-based PDF or DOCX.
- **Standard PDF Export Fonts:** Server-side PDF export uses `fpdf2` with core Helvetica fonts for fast, dependency-free cloud builds, normalizing special Unicode symbols (`—`, `•`, smart quotes) into ASCII/Latin-1 equivalents.
- **Stateless Processing:** Resumes and tailored outputs are processed in memory and not persisted to a database, keeping candidate data private and minimizing infrastructure complexity.
- **AI-Estimated Scores:** Match % and ATS Readiness scores are LLM-assessed heuristics grounded against the JD and resume text rather than a specific proprietary ATS vendor parser.
