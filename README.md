# StudyPal

StudyPal is a full-stack study platform that turns pasted notes and PDFs into AI-generated quizzes, flashcards, and smart notes. It combines a React frontend with a Hono API on Cloudflare Workers and Neon PostgreSQL for note storage.

**User testing:** More than 30 users have tested StudyPal.

## Features

- **AI-generated quizzes:** Create multiple-choice quizzes from study materials with a choice of 5, 10, 15, or 20 questions and four difficulty settings.
- **Flashcards and active recall:** Generate cards from notes and request AI-powered hints and explanations.
- **SM-2-based review:** Grade cards using four recall ratings—Again, Hard, Good, and Easy—to calculate per-card intervals and due dates. Review state currently lives in the active frontend session; it is not persisted or used to schedule future sessions.
- **Quiz response validation:** Zod schemas check generated quiz structure, question counts, unique IDs, answer options, and correct answers. Invalid output and transient API failures are retried up to three attempts.
- **Study materials:** Paste text or upload a PDF for OCR and content validation.
- **Smart notes:** Generate and save notes, with AI explanations for selected content.
- **16 API endpoints:** Hono routes cover health checks, authentication, uploads, quizzes, flashcards, AI notes, and note CRUD operations.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router |
| Backend | TypeScript, Hono, Cloudflare Workers |
| Database | Neon PostgreSQL, Drizzle ORM |
| AI and validation | Groq API, Mistral AI OCR, Zod |
| UI | GSAP, Three.js, Recharts, Lucide |

The current code calls Groq's OpenAI-compatible API for quiz and flashcard generation and Mistral for PDF OCR and content validation.

## Getting started

### Prerequisites

- Node.js 20.19 or later, or 22.12 or later (as required by Vite)
- npm
- A Neon PostgreSQL database, a Groq API key, and a Mistral API key

### Install dependencies

From the project root:

```bash
cd api
npm install
cd ../frontend
npm install
```

### Configure the API

Create `api/.dev.vars` for local Cloudflare Worker bindings:

```env
DATABASE_URL="your-neon-postgres-connection-string"
GROQ_API_KEY="your-groq-api-key"
MISTRAL_API_KEY="your-mistral-api-key"
```

Create `api/.env` with `DATABASE_URL` for Drizzle commands. Keep credentials out of version control. To synchronize the database schema, run `npm run db:push` from `api` after reviewing the target database.

Create `frontend/.env`:

```env
VITE_API_URL="http://localhost:8787"
```

### Run locally

In separate terminals:

```bash
cd api
npm run dev
```

```bash
cd frontend
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`; Wrangler normally serves the API at `http://localhost:8787`.

## Testing and scripts

Run the quiz validation and retry tests from `api`:

```bash
npm test
```

The five tests cover valid output, malformed JSON recovery, invalid answers, question counts, and authentication failures. They mock the AI API; they do not measure production response quality.

| Directory | Command | Purpose |
| --- | --- | --- |
| `api` | `npm run dev` | Start the local Worker |
| `api` | `npm test` | Run quiz service tests |
| `api` | `npm run db:generate` | Generate database migrations |
| `api` | `npm run db:push` | Push the schema to the configured database |
| `api` | `npm run deploy` | Deploy the Worker |
| `frontend` | `npm run dev` | Start the development server |
| `frontend` | `npm run build` | Build the frontend |
| `frontend` | `npm run lint` | Run ESLint |

## Project structure

```text
Study-flashcard/
├── api/       # Hono routes, AI services, database schema, and tests
└── frontend/  # React application and UI
```
