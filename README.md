<div align="center">

<img src="./public/highreach.png" alt="HighReach Logo" width="72" height="72" />

# HighReach

**The open-source, AI-native GoHighLevel alternative — built AI-first.**

Turn missed calls, inbound texts, and web leads into booked jobs in seconds using autonomous agents grounded in your business knowledge, live CRM state, and conversation history.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-1C1A17?style=flat-square)](./LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.1-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![PostgreSQL + pgvector](https://img.shields.io/badge/PostgreSQL-pgvector%20HNSW-336791?style=flat-square&logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)
[![Inngest](https://img.shields.io/badge/Workflows-Inngest-D94826?style=flat-square)](https://www.inngest.com/)
[![Tests](https://img.shields.io/badge/Tests-120%20passing-16A34A?style=flat-square)](./docs/guides/testing.md)

[Quick Start](#quick-start-60-seconds) · [How It Works](#what-happens-when-a-lead-calls) · [Screenshots](#inside-highreach) · [Architecture](#architecture) · [Docs](./docs/README.md) · [Contributing](#contributing)

<br />

<img src="./docs/assets/dashboard-overview.png" alt="HighReach Workspace Overview" width="100%" />

</div>

---

## Why HighReach Exists

GoHighLevel was built for clicking through 40 tabs and wiring brittle "if-this-then-that" snapshots. Then AI got bolted onto the side.

**HighReach flips the order: AI first, UI after.**

When a prospect calls while you're on a job, submits a form at midnight, or texts back with a pricing question, your team shouldn't have to dig through menus or send robotic templates. HighReach treats your business docs, CRM records, and live threads as working memory for durable autonomous agents—while the web UI stays out of your way until a human needs to approve a draft, step into a thread, or close a deal.

| | Legacy GoHighLevel & Traditional CRMs | HighReach (AI-Native) |
| :--- | :--- | :--- |
| **Who does the work** | Operators clicking forms, tags, and static templates | Autonomous agents that read context, reason, and act or draft |
| **Missed-call reply** | Static canned SMS (`"Sorry we missed you"`) | Grounded reply using your pricing, hours, active deals, and thread |
| **Safety model** | All-or-nothing automation triggers | `draft_only` by default; confidence-gated `auto_pilot` with full audit traces |
| **Data & retrieval** | Siloed tables with bolted-on chatbots | PostgreSQL `pgvector` HNSW + Hybrid Reciprocal Rank Fusion (RRF) |
| **Ownership** | Closed SaaS, agency lock-in, surprise overages | Self-hostable Next.js + PostgreSQL codebase you control |

---

## What Happens When a Lead Calls

Instead of voicemail or a generic auto-reply, every inbound event runs through a durable 5-step agent loop:

1. **Capture** — Telnyx fires `/api/webhooks/telnyx` on a missed call or inbound SMS. HighReach resolves the tenant, upserts the contact, and opens the conversation thread.
2. **Perceive (3-Pillar Context Assembler)** — `assembleAgentContext()` concurrently loads:
   - **Tenant Knowledge**: Top-ranked chunks from `pgvector` via Hybrid RRF (dense cosine + sparse keyword search).
   - **Contact History**: Profile, tags, active pipeline deals, upcoming appointments, and form submissions.
   - **Active Thread**: Chronological SMS/email history trimmed to a strict token budget.
3. **Deliberate** — An Inngest durable worker (`missed-call-super-agent`) reasons over the assembled context with OpenRouter (`deepseek/deepseek-v4`, OpenAI fallback) and produces a grounded reply + calibrated confidence score.
4. **Gate** — Checked against the tenant's `agent_configs` policy (`draft_only` by default, or `auto_pilot` with a configurable confidence threshold such as `0.85`).
5. **Act & Audit** — Low-confidence or `draft_only` runs land in the Unified Inbox for 1-click human approval; approved `auto_pilot` runs send immediately via Telnyx. Every reasoning step and action is logged in `agent_runs`.

---

## Inside HighReach

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/knowledge-base.png" alt="Knowledge Base and Semantic Test Bench" width="100%" />
      <br />
      <strong>Knowledge Base &amp; Semantic Test Bench</strong><br />
      Ingest FAQs, pricing sheets, and service docs into 1536-dim <code>pgvector</code> HNSW indexes. Test hybrid RRF recall and similarity thresholds live.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/unified-inbox.png" alt="Unified Omnichannel Inbox" width="100%" />
      <br />
      <strong>Unified Omnichannel Inbox</strong><br />
      3-pane workspace for SMS (Telnyx), Email (Resend), internal team notes, contact context, and 1-click AI draft review.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/assets/pipelines-board.png" alt="Visual Deal Pipelines Kanban Board" width="100%" />
      <br />
      <strong>Visual Deal Pipelines &amp; CRM</strong><br />
      Drag-and-drop Kanban boards with live stage value rollups, Smart Lists, CSV batch import, and full contact activity timelines.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/assets/dashboard-overview.png" alt="Workspace Overview" width="100%" />
      <br />
      <strong>Operations Hub &amp; Setup Guard</strong><br />
      Real-time KPIs, guided workspace setup, visual Inngest workflow builder, calendars with Google/Outlook sync, forms, and reputation tracking.
    </td>
  </tr>
</table>

---

## Core Modules

- **AI Grounding & Super Agents** (`src/lib/ai/`, `/dashboard/knowledge`) — Hierarchical chunking (`500` chars, `60`-char overlap), `1536`-dim embeddings, Hybrid RRF retrieval, 3-Pillar Context Assembler, per-tenant autonomy policies, and immutable `agent_runs` traces.
- **Unified Inbox** (`/dashboard/inbox`) — SMS, Email, internal notes, canned replies, adaptive polling, and AI-drafted responses.
- **Pipelines & Contacts CRM** (`/dashboard/pipelines`, `/dashboard/contacts`) — Multi-pipeline Kanban boards, stage value rollups, saved Smart Lists, bulk tagging, CSV import with row-level validation, and timelines.
- **Calendars & Public Booking** (`/dashboard/calendars`, `/book/[slug]`) — Availability schedules, buffers, date overrides, and two-way Google Calendar / Microsoft Outlook sync.
- **Lead Capture Forms** (`/dashboard/forms`, `/f/[id]`) — Drag-and-drop builder (`@dnd-kit`), conditional logic, theme controls, embed snippets, and instant CRM ingestion.
- **Visual Automations** (`/dashboard/automations`) — Node-based flow canvas (`@xyflow/react`) compiled into versioned snapshots executed durably by Inngest (`Action`, `Wait`, `If/Else`).
- **Reputation Management** (`/dashboard/reputation`) — Google & Facebook review monitoring, sentiment tracking, and response drafting.
- **Multi-Tenant Auth & RBAC** (`/dashboard/settings/*`) — Better Auth (`better-auth`) with Organization plugin, PostgreSQL-backed sessions, 3-step onboarding, and 3-tier RBAC (`owner`, `admin`, `member`) across 29 permissions.

---

## Architecture

```mermaid
flowchart LR
    subgraph Inbound["1. Inbound Events"]
        Telnyx["Telnyx\nCalls & SMS"]
        Forms["Forms\n/f/[id]"]
        Booking["Booking\n/book/[slug]"]
    end

    subgraph Memory["2. Data Sources (PostgreSQL + pgvector)"]
        KB[("Knowledge Base\nHNSW + RRF")]
        CRM[("CRM State\nDrizzle ORM")]
        Threads[("Threads\nSMS & Email")]
    end

    subgraph Agents["3. Durable Agent Runtime (Inngest)"]
        Context["3-Pillar Context\nAssembler"]
        LLM["Super Agent\nDeepSeek V4 / OpenAI"]
        Policy{"Autonomy Policy\ndraft_only | auto_pilot"}
    end

    subgraph Surface["4. Execution & Supervision UI"]
        Inbox["Unified Inbox\nHuman Approval"]
        Outbound["Autonomous Reply\nTelnyx / Resend"]
        Audit[("agent_runs\nAudit Log")]
    end

    Inbound --> Context
    KB & CRM & Threads --> Context
    Context --> LLM --> Policy
    LLM --> Audit
    Policy -->|Draft / Low Confidence| Inbox
    Policy -->|Auto-Pilot + High Confidence| Outbound
```

---

## Quick Start (60 Seconds)

**Prerequisites:** Node.js 20+ (22+ recommended for `pnpm test`), `pnpm`, and Docker (or PostgreSQL 16+ with `pgvector`).

```bash
# 1. Clone & start PostgreSQL 16 with pgvector
git clone https://github.com/zaynkorai/highreach.git
cd highreach
docker compose up -d

# 2. Install dependencies
pnpm install

# 3. Configure env & push schema
cp .env.example .env.local
pnpm exec drizzle-kit push

# 4. Run the app
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000), create a workspace at `/signup`, and walk through the 3-step onboarding flow.

> **Note:** HighReach runs locally without external AI/SMS API keys (using deterministic local embeddings and heuristic agent deliberation). If Turbopack hits a bundler error in restricted environments, run `pnpm exec next dev --webpack`.

<details>
<summary><strong>Environment variables &amp; optional integrations</strong></summary>

Minimum required in `.env.local`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/highreach"
BETTER_AUTH_SECRET="replace-with-at-least-32-character-random-secret"
BETTER_AUTH_URL="http://localhost:3000"
ADMIN_SECRET="replace-with-admin-impersonation-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Optional integrations (AI, SMS, Email, Workflows, Calendar OAuth):

```env
TOKEN_ENCRYPTION_KEY=""
OPENROUTER_API_KEY=""
OPENROUTER_MODEL="deepseek/deepseek-v4"
OPENAI_API_KEY=""
TELNYX_API_KEY=""
TELNYX_PUBLIC_KEY=""
TELNYX_MESSAGING_PROFILE_ID=""
RESEND_API_KEY=""
RESEND_FROM_EMAIL="HighReach <noreply@yourdomain.com>"
RESEND_WEBHOOK_SECRET=""
INNGEST_EVENT_KEY=""
INNGEST_SIGNING_KEY=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
OUTLOOK_CLIENT_ID=""
OUTLOOK_CLIENT_SECRET=""
```

For local Inngest workflow execution, run `npx inngest-cli@latest dev -u http://localhost:3000/api/inngest`. See [docs/guides/getting-started.md](./docs/guides/getting-started.md) for full setup and troubleshooting.

</details>

<details>
<summary><strong>Tech stack &amp; repository structure</strong></summary>

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.1 (App Router, React 19, Server Actions) |
| **Database & ORM** | PostgreSQL 16 + `pgvector` (HNSW) + Drizzle ORM (34 tables) |
| **AI & Retrieval** | OpenRouter (`deepseek/deepseek-v4`), OpenAI (`text-embedding-3-small`), Hybrid RRF |
| **Durable Runtime** | Inngest (multi-step workflows & event fan-out) |
| **Communications** | Telnyx (SMS & voice webhooks), Resend (email) |
| **Calendar Sync** | Google Calendar API (`googleapis`), Microsoft Graph (`@azure/msal-node`) |
| **UI & State** | Tailwind CSS v4, Shadcn UI / Radix, Zustand, OKLCH Design System |
| **Auth & Validation** | Better Auth (`better-auth` + Organization plugin), Zod v4, 29-permission RBAC |
| **Tests** | `node:test` + native TypeScript stripping (13 suites, 120 tests) |

```text
highreach/
├── .github/               # CI workflows, issue/PR templates & Dependabot
├── docs/                  # Guides, architecture specs, feature specs & assets
│   ├── architecture/      # AI-native architecture specifications
│   ├── guides/            # Setup, testing, and codebase reference
│   ├── specs/             # Feature specifications
│   ├── archive/           # Historical engineering records & milestones
│   └── assets/            # Documentation screenshots
├── public/                # Static brand & PWA assets
├── scripts/               # Build/install utility scripts
├── db/                    # Incremental SQL migrations & migrate.mjs
├── src/
│   ├── app/               # App Router pages, server actions & API routes
│   ├── components/        # Shared UI & layout components
│   ├── inngest/           # Durable background functions & Super Agents
│   ├── lib/               # ai/, auth/, db/, inngest/, integrations/, rbac/, services/
│   ├── stores/            # Zustand client stores
│   ├── types/             # Shared TypeScript types
│   └── __tests__/         # 13 unit test suites (120 passing tests)
├── docker-compose.yml     # Local PostgreSQL 16 + pgvector service
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

</details>

---

## Roadmap

- [x] **P0 — Speed-to-Lead Foundation**: Unified Inbox (SMS/Email), Contacts CRM + CSV import, Missed Call Text-Back, Forms builder, JWT Auth, RBAC, Multi-tenant isolation.
- [x] **P1 — Conversion Core**: Kanban Deal Pipelines, Visual Inngest Workflow Builder, Reputation Management, Calendars with Google/Outlook two-way sync.
- [ ] **P2 — AI-Native Core & Autonomous Agents**:
  - [x] `pgvector` Knowledge Base + Hybrid RRF retrieval + Interactive Semantic Test Bench.
  - [x] 3-Pillar Context Assembler (`assembleAgentContext`).
  - [x] Speed-to-Lead Super Agent + Tenant Autonomy Policy (`draft_only` / `auto_pilot`) + `agent_runs` audit log.
  - [ ] Typed Tool Registry (Vercel AI SDK tool calling for SMS, Email, Calendar, CRM mutations).
  - [ ] Autonomous Booking Concierge & Review Guardian agents.

---

## Documentation

| Guide | What's Inside |
| :--- | :--- |
| [docs/guides/getting-started.md](./docs/guides/getting-started.md) | Full local setup, `pgvector` configuration, Inngest dev runner, and troubleshooting |
| [docs/architecture/ai-native-architecture.md](./docs/architecture/ai-native-architecture.md) | Deep dive into Data Sources, 3-Pillar Context Assembly, Hybrid RRF, and Agent Guardrails |
| [docs/guides/reference.md](./docs/guides/reference.md) | Scripts, API routes, RBAC permission matrix, and OKLCH design tokens |
| [docs/guides/testing.md](./docs/guides/testing.md) | Unit test inventory (120 tests) and multi-tenant verification checklists |
| [docs/README.md](./docs/README.md) | Complete index of specs and historical engineering records |

---

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide. Before opening a pull request, run the verification suite from the repository root:

```bash
pnpm test                # 120 unit tests (node:test)
pnpm exec tsc --noEmit   # Strict TypeScript check
pnpm lint                # ESLint
pnpm build               # Production build
```

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep changes scoped, typed, and covered by unit tests in `src/__tests__/`.
3. Open a pull request describing the user problem and how to verify it.

---

## License

HighReach is released under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE).
