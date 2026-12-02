# Humanly AI

> **Write naturally. Sound like yourself.**

Humanly AI is a production-oriented AI writing assistant designed to help users refine and humanize written content for clarity, natural flow, and readability while preserving their authentic voice, facts, and citations.

---

## Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide React
- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydantic, Pydantic Settings, Groq Python SDK
- **AI:** Groq API (`openai/gpt-oss-120b` default model with strict JSON Schema structured outputs)
- **Database (upcoming milestone):** SQLite
- **Deployment Targets:** Vercel (Frontend), Render (Backend)

---

## Folder Architecture

```text
HumanlyAI/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── assets/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   ├── package.json
│   └── .env.example
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── router.py
│   │   │   └── routes/
│   │   │       ├── health.py
│   │   │       └── humanize.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── exceptions.py
│   │   ├── schemas/
│   │   │   ├── health.py
│   │   │   └── humanizer.py
│   │   ├── services/
│   │   │   ├── groq_service.py
│   │   │   └── humanizer_service.py
│   │   ├── prompts/
│   │   │   └── humanizer.py
│   │   ├── database/
│   │   └── tests/
│   │       ├── conftest.py
│   │       ├── test_groq_service.py
│   │       ├── test_health.py
│   │       └── test_humanize.py
│   ├── scripts/
│   │   └── live_groq_smoke_test.py
│   ├── pytest.ini
│   ├── requirements.txt
│   └── .env.example
│
├── .gitignore
├── README.md
└── docker-compose.yml
```

---

## Groq API Setup

Humanly AI uses the **Groq API** (`openai/gpt-oss-120b`) for AI-powered rewriting.

### 1. Obtain a Groq API Key

1. Sign in or create an account at the [GroqCloud Console](https://console.groq.com/).
2. Navigate to **API Keys** and create a new API key.
3. Copy the key immediately (do not share or commit it to Git).

### 2. Configure `backend/.env`

Copy `backend/.env.example` to `backend/.env` and add your API key:

```env
APP_ENV=development
API_PREFIX=/api/v1
ALLOWED_ORIGINS=http://localhost:5173
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
GROQ_TIMEOUT_SECONDS=60
MAX_INPUT_CHARACTERS=20000
```

> **Security Note:** `.env` files are excluded via `.gitignore`. Never place real API keys in `.env.example` or commit `.env` to version control. The backend starts normally even if `GROQ_API_KEY` is blank, returning HTTP `503` on humanization requests until configured.

### Frontend (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## Setup & Running Locally

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

Install dependencies and start the server:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Health check: `http://localhost:8000/api/v1/health`
- Swagger UI: `http://localhost:8000/docs`

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application in your browser at: `http://localhost:5173`

---

## Writing Styles & Rewriting Intensities

### Available Writing Styles (`style`)

| Style | Behavior |
| :--- | :--- |
| `academic` | Formal, readable scholarly tone with logical transitions and preserved citations. |
| `professional` | Clear, polished, confident workplace tone without excessive formality. |
| `conversational` | Natural, friendly, approachable flow without forced slang. |
| `simple` | Straightforward plain English with simplified complex sentences. |
| `technical` | High technical precision preserving domain terms, code, formulas, and values. |

### Available Rewriting Intensities (`intensity`)

| Intensity | Behavior |
| :--- | :--- |
| `light` | Minimal editing to fix awkward phrasing while preserving original structure. |
| `moderate` | Improves sentence construction, transitions, and readability while keeping key structure. |
| `strong` | Allows substantial sentence/paragraph restructuring while preserving all facts and claims. |

---

## Testing Humanization

### Via `curl` (or Swagger UI at `/docs`)

```bash
curl -X POST http://localhost:8000/api/v1/humanize \
  -H "Content-Type: application/json" \
  -d '{
    "text": "The utilization of artificial intelligence has significantly transformed the educational sector by providing students with innovative opportunities for learning and knowledge acquisition.",
    "style": "academic",
    "intensity": "moderate",
    "preserve_meaning": true,
    "preserve_citations": true
  }'
```

### Automated Unit & API Tests (`pytest`)

All automated tests mock the Groq client and run without requiring a real `GROQ_API_KEY` or network access:

```bash
cd backend
.\.venv\Scripts\pytest -v
```

### Optional Live Integration Smoke Test

To manually verify end-to-end communication with the real Groq API after setting `GROQ_API_KEY` in `backend/.env`:

```bash
cd backend
.\.venv\Scripts\python.exe scripts\live_groq_smoke_test.py
```

---

## Running with Docker Compose

Start both services for local development:

```bash
docker compose up
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000/api/v1/health`
