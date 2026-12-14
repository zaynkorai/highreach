# Getting Started with HighReach

Local development guide for running HighReach end-to-end (Next.js 16 + PostgreSQL 16 with `pgvector` + Inngest).

---

## 1. Prerequisites

- **Node.js 20+** (Node 22+ recommended for native TypeScript stripping in `pnpm test`)
- **pnpm** (`corepack enable` or `npm i -g pnpm`)
- **PostgreSQL 16+** with the **`pgvector`** extension

### Running PostgreSQL + `pgvector` via Docker Compose (Recommended)

```bash
docker compose up -d
```

If using a local PostgreSQL installation without Docker, ensure `pgvector` is installed for your exact PostgreSQL major version, then run:

```bash
createdb highreach
psql -d highreach -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

---

## 2. Install Dependencies

```bash
pnpm install
```

> `postinstall` automatically runs `scripts/patch-xyflow.mjs` to apply the React 19 `EdgeRenderer` key compatibility patch for `@xyflow/react`.

---

## 3. Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

### Core Variables (Required)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection URI | `postgresql://postgres:postgres@localhost:5432/highreach` |
| `BETTER_AUTH_SECRET` | Secret key (32+ chars) for signing Better Auth sessions & OAuth state | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Better Auth base URL | `http://localhost:3000` |
| `ADMIN_SECRET` | Secret for `/api/admin/impersonate` | `openssl rand -hex 16` |
| `NEXT_PUBLIC_APP_URL` | Base URL for links, OAuth callbacks, and OpenRouter referer | `http://localhost:3000` |

### AI & Retrieval Variables (Optional)

HighReach works offline/locally without AI API keys by falling back to deterministic unit-normalized embeddings and heuristic agent deliberation. To enable live models:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `OPENROUTER_API_KEY` | Primary LLM reasoning key for Super Agents | — |
| `OPENROUTER_MODEL` | OpenRouter model slug | `deepseek/deepseek-v4` |
| `OPENAI_API_KEY` | Fallback LLM reasoning & `text-embedding-3-small` (1536-dim) vectors | — |

### Communications, Workflows & Calendar Sync (Optional)

| Variable | Service |
| :--- | :--- |
| `TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY`, `TELNYX_MESSAGING_PROFILE_ID` | Inbound/outbound SMS & missed-call webhooks |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET` | Transactional & workflow emails + delivery webhooks |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Durable workflow & Super Agent execution |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Calendar & Google Reviews OAuth |
| `OUTLOOK_CLIENT_ID`, `OUTLOOK_CLIENT_SECRET` | Microsoft Outlook Calendar OAuth |
| `TOKEN_ENCRYPTION_KEY` | Optional dedicated key for encrypting OAuth tokens at rest (falls back to `BETTER_AUTH_SECRET`) |

---

## 4. Push Database Schema

Push the Drizzle schema (`src/lib/db/schema.ts`, 34 tables) to PostgreSQL:

```bash
pnpm exec drizzle-kit push
```

Alternatively, check or apply incremental SQL migrations via the bundled runner:

```bash
pnpm db:migrate:status
pnpm db:migrate
```

---

## 5. Run the App & Workflows

### Start Next.js

```bash
pnpm dev
```

If Turbopack encounters a runtime panic in your environment, start the dev server with Webpack:

```bash
pnpm exec next dev --webpack
```

### Start Inngest Dev Server (Optional — for local background workflows & agents)

In a separate terminal:

```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

---

## 6. First Login & Workspace Walkthrough

1. Open [http://localhost:3000](http://localhost:3000) to view the landing page and interactive **Speed-to-Lead Simulator**.
2. Go to `/signup` and create a workspace account (`Full Name`, `Business Name`, `Email`, `Password` 8+ chars).
3. Complete the 3-step `/onboarding` wizard (**Profile** → **Company** → **Finish**).
4. Explore `/dashboard`:
   - **Knowledge Base (`/dashboard/knowledge`)**: Add an FAQ or service catalog entry, then test semantic retrieval in the **Interactive Semantic Test Bench**.
   - **Unified Inbox (`/dashboard/inbox`)**: Manage SMS, Email, internal notes, and AI-drafted replies.
   - **Pipelines (`/dashboard/pipelines`)** & **Contacts (`/dashboard/pipelines/contacts`)**: Manage deals, stages, tags, Smart Lists, and CSV imports.
   - **Calendars (`/dashboard/calendars`)**: Configure schedules, availability, overrides, and share `/book/[slug]`.
   - **Forms (`/dashboard/forms`)**: Build drag-and-drop lead forms and share `/f/[id]`.
   - **Automations (`/dashboard/automations`)**: Compose visual workflows executed by Inngest.
   - **Reputation (`/dashboard/reputation`)**: Track reviews and draft responses.
   - **Settings (`/dashboard/settings`)**: Manage organization profile, personal account, team RBAC roles, integrations, and billing.

---

## Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `error: database "highreach" does not exist` | PostgreSQL database not created | Run `createdb highreach` |
| `error: type "vector" does not exist` | `pgvector` extension not installed/enabled on the DB | Use `pgvector/pgvector:pg16` Docker image or install `pgvector` and run `CREATE EXTENSION IF NOT EXISTS vector;` |
| `An unexpected Turbopack error occurred` on `next dev` | Turbopack native bundler failure in restricted environments | Run `pnpm exec next dev --webpack` |
| `Failed to create account. Please try again.` on `/signup` | Database unreachable or schema tables missing | Verify `DATABASE_URL` in `.env.local` and run `pnpm exec drizzle-kit push` |
