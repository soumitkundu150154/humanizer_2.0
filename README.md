# Humanly AI

> **Write naturally. Sound like yourself.**

Humanly AI is a production-oriented AI writing assistant designed to help users refine and humanize written content while preserving their authentic voice.

---

## Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide React
- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydantic, Pydantic Settings
- **AI (upcoming milestone):** Groq API (`llama-3.3-70b-versatile`)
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
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── prompts/
│   │   ├── database/
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── .gitignore
├── README.md
└── docker-compose.yml
```

---

## Environment Configuration

Copy the `.env.example` templates before starting local services:

### Frontend (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:8000
```

### Backend (`backend/.env`)

```env
APP_ENV=development
API_PREFIX=/api/v1
ALLOWED_ORIGINS=http://localhost:5173
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
```

> **Note:** `GROQ_API_KEY` is optional in Milestone 1 and can be left blank for local development. Never commit `.env` files or real API keys.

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

Verify the health endpoint at: `http://localhost:8000/api/v1/health`

Expected response:

```json
{
  "status": "healthy",
  "application": "Humanly AI"
}
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application in your browser at: `http://localhost:5173`

---

## Running with Docker Compose

You can also start both services together for local development without a Groq API key:

```bash
docker compose up
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000/api/v1/health`
