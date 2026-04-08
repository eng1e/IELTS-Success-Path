# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## App: IELTS Mastery

A full-featured IELTS preparation platform. Default user is always ID=1.

### Pages

| Route | Page |
|-------|------|
| `/` | Dashboard (streak, progress, activity) |
| `/diagnostic` | 12-question diagnostic test (Reading, Writing, Listening, Speaking) |
| `/study-plan` | Weekly study plan with task management |
| `/resources` | 4-skill resource centre with AI tools |
| `/tasks` | Task list with gamification |
| `/achievements` | Badges and leaderboard |
| `/profile` | User profile and target band score |

### Resources Page (`/resources`)

4-tab resource centre at `/resources`:

- **Listening**: 5 IELTS-style audio tracks with OpenAI TTS generation (nova voice, British English style). Each track has a full transcript, level badge, source attribution. `POST /api/ai/tts` streams WAV audio.
- **Reading**: 3 academic reading passages with text highlighting (4 colors, select to highlight). True/False/Not Given + MCQ comprehension questions with reveal-on-demand answers.
- **Writing**: Task 1 and Task 2 prompt banks (3 each). Textarea with word counter. `POST /api/ai/assess-writing` returns streamed OpenAI band score feedback with criteria breakdown.
- **Speaking**: Part 1/2/3 question bank (10 questions). Web Speech API (SpeechRecognition) for STT. `POST /api/ai/speaking-feedback` returns streamed examiner feedback.

### AI Integration

Uses **Replit AI Integrations (OpenAI)** — no user API key needed, billed to Replit credits.

- `POST /api/ai/tts` — text-to-speech via `gpt-audio` model (WAV output)
- `POST /api/ai/assess-writing` — IELTS writing band score via `gpt-5.2` (SSE stream)
- `POST /api/ai/speaking-feedback` — speaking examiner feedback via `gpt-5.2` (SSE stream)

### Diagnostic Listening Player

`ListeningPlayer` component (`src/components/listening-player.tsx`) renders for listening questions in the diagnostic test. Uses `POST /api/ai/tts` to generate real British English audio (no Web Speech API).

### Data Files (frontend)

- `src/data/listening-resources.ts` — 5 tracks with transcripts + 4 external resource links
- `src/data/reading-passages.ts` — 3 passages with questions and answers
- `src/data/writing-prompts.ts` — 6 prompts (3 Task 1, 3 Task 2)
- `src/data/speaking-questions.ts` — 10 questions (Parts 1, 2, 3) with tips and cue cards

### Speaking Exam Page (`/speaking-exam`)

Full IELTS Speaking simulator with AI examiner:

- **Level Selection**: Choose from 6 CEFR levels (A1→C2) and IELTS part (1/2/3). Each level card shows band range and description.
- **Placement Test**: 5 progressive written questions (A2→C2). Submitted to `POST /api/ai/placement-test` → returns `cefr_level` + `band_score`. Result saved to `placement_results` DB table.
- **Exam Interface**: Question displayed with cue card points (Part 2) and tips. Web Speech API (SpeechRecognition) records voice → transcript. Submit to `POST /api/ai/speaking-exam` for structured JSON feedback.
- **AI Feedback Panel**:
  - `BandScoreRing` — animated SVG ring gauge (1.0–9.0)
  - `CriterionBar` — 4 criterion progress bars: Fluency, Vocabulary, Grammar, Pronunciation
  - `VocabBoosterCard` — 2-3 weak phrases extracted from speech with B2/C1/C2 upgrades
- **Session History**: All sessions stored in `speaking_sessions` DB table. History screen shows avg band, total sessions, latest score, and full session list with `GET /api/speaking-sessions/:userId`.

### DB Tables Added

| Table | Purpose |
|-------|---------|
| `speaking_sessions` | Stores speaking sessions with full AI feedback JSON |
| `placement_results` | Stores CEFR placement test results per user |

### Key Architecture Notes

- Route ordering in Express matters: specific routes before wildcards
- `Badge` component renders as `<div>` — never nest inside `<p>`
- API server port: 8080. Vite frontend port: 21473. Proxied at port 80.
- AI routes: `POST /api/ai/tts`, `POST /api/ai/assess-writing`, `POST /api/ai/speaking-feedback`
- OpenAI env vars: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (auto-set by Replit)
