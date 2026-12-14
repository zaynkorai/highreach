# Contributing to HighReach

Contributions are welcome. Follow this workflow to keep changes clean, verifiable, and aligned with the codebase.

## Prerequisites

- Node.js 22+ (see `.nvmrc`)
- `pnpm`
- Docker (for PostgreSQL 16 + `pgvector`)

## Local Setup

```bash
docker compose up -d
pnpm install
cp .env.example .env.local
pnpm exec drizzle-kit push
pnpm dev
```

See [docs/guides/getting-started.md](./docs/guides/getting-started.md) for environment variables, Inngest local dev, and troubleshooting.

## Development Workflow

1. Fork the repository and branch from `main`:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Keep pull requests focused on a single concern.
3. Add or update unit tests in `src/__tests__/` for logic changes.
4. Preserve tenant isolation on every database query (`tenantId` scoping) and enforce RBAC checks on server actions and API routes.

## Verification Checklist

Run all checks locally before opening a pull request:

```bash
pnpm test                # Unit tests (node:test)
pnpm exec tsc --noEmit   # Strict TypeScript check
pnpm lint                # ESLint
pnpm build               # Production build
```

## Commit Style

Use concise, imperative commit messages (Conventional Commits recommended):

- `feat(inbox): add keyboard shortcut for AI draft approval`
- `fix(auth): invalidate token version on password reset`
- `docs(guides): update local pgvector setup steps`

## Reporting Bugs & Feature Requests

Use the issue templates in `.github/ISSUE_TEMPLATE/` and include reproduction steps, expected vs. actual behavior, and environment details.
