# HighReach Application Reference

Primary Next.js 16 application for HighReach — an open-source, AI-native GoHighLevel alternative.

---

## Architecture & Stack

- **Framework**: Next.js 16.1 (React 19, App Router, Server Components, Server Actions)
- **Database**: PostgreSQL 16 + `pgvector` (HNSW cosine index) via Drizzle ORM (`src/lib/db/schema.ts`, 32 tables)
- **AI Engine**: 3-Pillar Context Assembler, Hybrid RRF Semantic Search, OpenRouter (`deepseek/deepseek-v4`) + OpenAI (`text-embedding-3-small`) fallback (`src/lib/ai/`)
- **Auth & RBAC**: Stateless signed JWT cookies (`jose`), `bcryptjs` hashing, token-version invalidation, sliding-window rate limiting, and 3-tier RBAC (`owner`, `admin`, `member`)
- **Background Workflows**: Inngest durable functions (`src/inngest/functions/` & `src/lib/inngest/`)
- **Client State**: Zustand stores (`src/stores/`) with `zundo` undo/redo support for builders
- **UI & Styling**: Tailwind CSS v4, Radix / Shadcn UI primitives, Lucide React icons, OKLCH Design System
- **Testing**: Node.js Test Runner (`node:test`) with `--experimental-strip-types` (12 suites, 126 passing tests)

---

## Available Scripts

Run all commands from the repository root using `pnpm`:

```bash
# Development server (Turbopack)
pnpm dev

# Development server (Webpack fallback)
pnpm exec next dev --webpack

# Production build & start
pnpm build
pnpm start

# Unit tests (126 tests)
pnpm test

# Static analysis
pnpm exec tsc --noEmit
pnpm lint

# Database migrations (supabase/migrate.mjs)
pnpm db:migrate
pnpm db:migrate:status
pnpm db:migrate:create <migration_name>

# Drizzle Kit schema operations
pnpm exec drizzle-kit push
pnpm exec drizzle-kit generate
pnpm exec drizzle-kit studio
```

---

## Environment Variables

Create `.env.local` (see `.env.example`):

```env
# ── Core Database & Security (Required) ──
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/highreach"
AUTH_SECRET="at-least-32-character-random-secret"
ADMIN_SECRET="admin-impersonation-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# ── AI Reasoning & Embeddings (Optional — falls back to deterministic local mode) ──
OPENROUTER_API_KEY=""
OPENROUTER_MODEL="deepseek/deepseek-v4"
OPENAI_API_KEY=""

# ── Telephony & SMS (Telnyx) ──
TELNYX_API_KEY=""
TELNYX_PUBLIC_KEY=""
TELNYX_PHONE_NUMBER=""

# ── Transactional Email (Resend) ──
RESEND_API_KEY=""

# ── Durable Workflows (Inngest) ──
INNGEST_EVENT_KEY=""
INNGEST_SIGNING_KEY=""

# ── Calendar & Reputation OAuth Integrations ──
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
MICROSOFT_CLIENT_ID=""
MICROSOFT_CLIENT_SECRET=""
```

---

## Directory Structure

```text
src/
├── app/
│   ├── page.tsx                     # Public landing page + interactive Speed-to-Lead simulator
│   ├── (auth)/                      # /login, /signup, /forgot-password, /reset-password
│   ├── onboarding/                  # 3-step workspace onboarding wizard
│   ├── f/[id]/                      # Public lead capture form renderer & submission action
│   ├── book/[slug]/                 # Public calendar booking widget
│   ├── privacy/ & terms/            # Legal pages
│   ├── api/
│   │   ├── inngest/route.ts         # Inngest webhook & function registry
│   │   ├── webhooks/telnyx/route.ts # Telnyx inbound SMS & missed-call webhook
│   │   └── admin/impersonate/route.ts
│   └── dashboard/
│       ├── page.tsx                 # Workspace Overview metrics & recent activity
│       ├── inbox/                   # 3-pane Unified Inbox (SMS, Email, Notes, AI drafts)
│       ├── calendars/               # Schedules, availability, date overrides, external sync
│       ├── pipelines/               # Kanban deal board + /pipelines/contacts
│       ├── contacts/                # CRM contacts, Smart Lists, CSV import, timeline drawer
│       ├── forms/                   # Drag-and-drop form builder & embed codes
│       ├── reputation/              # Review monitoring, sentiment & response templates
│       ├── automations/             # Visual workflow canvas (@xyflow/react) & run history
│       ├── knowledge/               # Knowledge Base CRUD + Interactive Semantic Test Bench
│       └── settings/                # Organization, Account, Team, Integrations, Billing
├── components/                      # Layout, sidebar, landing sections, Shadcn UI primitives
├── inngest/functions/               # missed-call, new-lead, deal-won, review-request, calendar/reputation syncs
├── lib/
│   ├── ai/                          # chunking, embedding, semantic-retrieval, context, agent-runner, agent-policy, agent-audit
│   ├── auth/                        # JWT session, password hashing, rate-limit, auth server actions
│   ├── db/                          # Drizzle client & schema.ts (32 PostgreSQL tables)
│   ├── inngest/                     # Inngest client, graph workflow interpreter & action executors
│   ├── integrations/                # Google Calendar, Outlook Calendar, Google Reviews, OAuth state
│   ├── rbac/                        # Permission map & server-side guard
│   ├── services/                    # Domain services (contact, inbox, pipeline, calendar, form, knowledge)
│   ├── types/                       # Shared database & domain interfaces
│   └── validations/                 # Zod v4 schemas
├── stores/                          # Zustand client stores
└── __tests__/                       # 12 unit test files
```

---

## API Routes & Webhooks

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/inngest` | `GET`, `POST`, `PUT` | Serves all 10 registered Inngest functions (`missedCallAutomation`, `newLeadWelcome`, `dealWonNotification`, `reviewRequest`, `pushToExternalCalendar`, `syncExternalEvents`, `syncAllGoogleReviews`, `processEvent`, `executeWorkflow`, `helloWorld`) |
| `/api/webhooks/telnyx` | `POST` | Receives inbound Telnyx SMS (`message.received`) and call events; resolves tenant/contact/conversation and dispatches Inngest events |
| `/api/admin/impersonate` | `POST` | Admin-secret-protected tenant impersonation for support debugging |

---

## RBAC Permission Matrix

Defined in `src/lib/rbac/permissions.ts` across 29 permissions:

| Role | Access Scope |
| :--- | :--- |
| `owner` | Full access to all 29 permissions including `billing.write`, `team.change_role`, `team.remove`, `ai.manage` |
| `admin` | All permissions except `billing.write` |
| `member` | Read/write on contacts, conversations, pipelines, calendars, knowledge; read-only on forms, reputation, automations, settings, team; no delete or billing/AI admin access |

---

## Design System Tokens (OKLCH)

Configured in `src/app/globals.css` (Palette #3 — Earthen Bone & Searing Terracotta, APCA Lc 74+):

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Role |
| :--- | :--- | :--- | :--- |
| `--background` | `oklch(0.975 0.008 85)` (`#F6F4EF`) | `oklch(0.13 0.008 260)` (`#121316`) | Earthen Bone / Smoked Obsidian canvas |
| `--foreground` | `oklch(0.18 0.015 45)` (`#1C1A17`) | `oklch(0.96 0.005 85)` (`#F3F4F6`) | Primary text (14:1 contrast) |
| `--card` | `oklch(1 0 0)` | `oklch(0.17 0.01 260)` (`#1A1C20`) | Elevated containers |
| `--border` | `oklch(0.90 0.012 85)` (`#E2DDD2`) | `oklch(0.24 0.01 260)` | Structural dividers |
| `--primary` | `oklch(0.59 0.205 36.5)` (`#D94826`) | `oklch(0.63 0.215 36.5)` | Searing Terracotta action accent |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.55 0.22 25)` | Destructive/error states |

---

## Running Tests

```bash
pnpm test
```

Runs 12 suites in `src/__tests__/` (**126 tests total**):
- `action-handler.test.ts` — Server Action response envelope
- `auth.test.ts` — Password hashing, JWT `tokenVersion`, rate limiting, RBAC
- `calendar.test.ts` — Slot generation, buffers, date overrides, external conflicts
- `contact.csv.test.ts` — CSV parsing & row validation
- `contact.validation.test.ts` — Contact Zod schemas
- `context-assembler.test.ts` — 3-pillar context assembly & token windowing
- `forms.test.ts` — Form schema & conditional logic
- `inbox.test.ts` — Conversation & message utilities
- `knowledge.test.ts` — Chunking, 1536-dim embeddings, cosine similarity, Hybrid RRF
- `pipeline.test.ts` — Opportunities, stages, re-indexing & value rollups
- `super-agents.test.ts` — Agent deliberation, confidence gating, OpenRouter/DeepSeek V4 routing
- `workflow-engine.test.ts` — Template interpolation, conditions, wait parsing, graph branching
