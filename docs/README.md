# HighReach Documentation

Documentation for **HighReach** — an open-source, AI-native GoHighLevel alternative built AI-first.

---

## Guides & Architecture

| Document | Description |
| :--- | :--- |
| [guides/getting-started.md](./guides/getting-started.md) | Local development setup, PostgreSQL + `pgvector` configuration, environment variables, Inngest local runner, and troubleshooting |
| [architecture/ai-native-architecture.md](./architecture/ai-native-architecture.md) | Core AI-first architecture: Data Sources (`pgvector`), 3-Pillar Context Assembler, Hybrid RRF retrieval, Durable Inngest Agents, and safety guardrails |
| [guides/testing.md](./guides/testing.md) | Unit testing (`node:test`, 12 suites / 126 tests), static checks, and E2E verification checklist |
| [guides/reference.md](./guides/reference.md) | Directory structure, scripts, API routes, RBAC permission matrix, and OKLCH design tokens |

## Feature Specifications

| Document | Status | Description |
| :--- | :--- | :--- |
| [specs/forms.md](./specs/forms.md) | Implemented | Drag-and-drop form builder (`@dnd-kit`), Zustand undo/redo store, conditional logic, and embeddable public forms (`/f/[id]`) |
| [specs/payments-invoicing-signatures.md](./specs/payments-invoicing-signatures.md) | Planned Spec | Text-to-pay invoicing, Stripe Connect, and e-signatures blueprint |
| [specs/social-studio.md](./specs/social-studio.md) | Standalone Spec | Multi-platform social scheduling & comment-to-lead specification |

## Archive & Historical Records

| Document | Description |
| :--- | :--- |
| [archive/task.md](./archive/task.md) | Milestone checklist (P0, P1, P2) |
| [archive/lite.md](./archive/lite.md) | Product positioning and competitive strategy against legacy CRMs |
| [archive/staff.md](./archive/staff.md) | Pre-development Staff Engineer review (historical; stack later migrated from Supabase Auth to custom JWT + Drizzle ORM) |
| [archive/principal.md](./archive/principal.md) | Pre-development Principal Engineer signoff (historical) |
