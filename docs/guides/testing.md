# HighReach Testing & Verification Guide

Testing strategy covering automated unit tests, static verification, and end-to-end manual/browser checks.

---

## 1. Automated Unit Test Suite

HighReach uses Node.js's built-in test runner (`node:test`) with native TypeScript type stripping (`--experimental-strip-types`)—no Jest or Vitest transpilation layer required.

```bash
pnpm test
```

### Current Test Inventory (13 Suites, 120 Tests)

| Test File | Scope |
| :--- | :--- |
| `src/__tests__/action-handler.test.ts` | Standardized Server Action response envelopes & error capture |
| `src/__tests__/auth.test.ts` | RBAC role permission matrix (`owner`, `admin`, `member`) |
| `src/__tests__/calendar.test.ts` | Recurring slot generation, buffers, full-day/custom date overrides, internal & external conflict detection |
| `src/__tests__/contact.csv.test.ts` | CSV contact parsing, normalization, and row-level validation |
| `src/__tests__/contact.validation.test.ts` | Zod v4 contact schemas |
| `src/__tests__/context-assembler.test.ts` | 3-pillar context assembly (Tenant Knowledge + Contact History + Active Thread) and sliding-window token budgeting |
| `src/__tests__/forms.test.ts` | Form builder schemas, field validation, and conditional logic |
| `src/__tests__/inbox.test.ts` | Omnichannel conversation & message helpers |
| `src/__tests__/knowledge.test.ts` | Hierarchical chunking, 1536-dim embeddings, cosine similarity, Hybrid Reciprocal Rank Fusion (RRF), Zod validation |
| `src/__tests__/pipeline.test.ts` | Opportunity/pipeline/stage schemas, drag-and-drop re-indexing, stage value totals |
| `src/__tests__/security.test.ts` | AES-256-GCM OAuth token encryption, HMAC OAuth state CSRF verification, constant-time secret comparison |
| `src/__tests__/super-agents.test.ts` | Autonomy policy defaults (`draft_only`), confidence thresholding, JSON extraction, OpenRouter (`deepseek/deepseek-v4`) & custom model routing |
| `src/__tests__/workflow-engine.test.ts` | Dot-notation property lookup, template interpolation, condition operators, Inngest wait-time parsing, graph branching |

---

## 2. Static & Build Checks

Run before opening a PR or deploying:

```bash
pnpm exec tsc --noEmit   # Strict TypeScript check
pnpm lint                # ESLint (eslint-config-next)
pnpm build               # Production bundle (next build --webpack)
```

---

## 3. Critical Verification Checklists

### Multi-Tenant Isolation & Auth
- Unauthenticated requests to `/dashboard/*` and `/onboarding` redirect to `/login`.
- Authenticated users with `onboardingCompleted = false` are redirected from `/dashboard` to `/onboarding`.
- Every Server Action and database query scopes records by `session.tenantId`.
- Sessions are backed by Better Auth (`sessions` table) and scoped to the active organization (`activeOrganizationId`).
- RBAC guards enforce `owner`, `admin`, and `member` permissions (`src/lib/rbac/permissions.ts`).

### AI-Native Grounding & Guardrails
- New tenants default to `autonomyMode = 'draft_only'` with `confidenceThreshold = 0.85`.
- Low-confidence or `draft_only` agent runs save drafts in `messages` (`metadata.is_draft = true`) and log traces in `agent_runs` without sending external SMS.
- Vector retrieval queries filter strictly by `tenant_id`.

### Speed-to-Lead Webhooks & Workflows
- `POST /api/webhooks/telnyx` resolves the tenant by destination phone number, upserts the contact and conversation, and dispatches Inngest events.
- Workflow graphs execute `Action`, `Wait`, and `If/Else` branches against immutable published snapshots (`workflow_versions`).
