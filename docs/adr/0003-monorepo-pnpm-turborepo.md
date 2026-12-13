# 0003. Single monorepo with pnpm workspaces and Turborepo

- **Status**: Proposed
- **Date**: 2026-12-13

## Context

WonMyo consists of a mobile app, a self-hosted server, and shared code
(calculations, schemas, types). Changes often span several of them, e.g.
adding a field touches the schema, the app and the server at once.
Contributors should be able to clone one repository and run everything.

## Decision

Use one public repository organized as a **pnpm workspaces** monorepo, with
**Turborepo** for task orchestration and caching.

```
apps/
  mobile/        Expo app
  server/        Sync API + MCP server (Hono), shipped as a Docker image
packages/
  core/          Calculations (volume, e1RM, PRs), domain types, Zod schemas
  db/            Drizzle table definitions and migrations shared by app and server
  schema/        Generated public JSON Schema files, versioned
  exercises/     Built-in exercise dataset and muscle mapping
  config/        Shared tsconfig, ESLint, Prettier settings
docs/
```

Rules:

- `packages/*` must not depend on `apps/*`.
- `packages/core` is pure TypeScript with no React Native or Node-only APIs,
  so it runs in the app, the server and tests.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **pnpm + Turborepo** | Fast installs, strict dependencies, simple config, task caching | pnpm symlinks need Metro configuration (supported by Expo SDK) |
| npm/Yarn workspaces | Built in | Slower; Yarn PnP has RN compatibility issues |
| Nx | Powerful generators and graph | More configuration than this project needs |
| Separate repositories | Independent releases | Cross-cutting changes need several PRs; shared code must be published |

## Consequences

- **Positive**: one PR can change schema, app and server together; CI tests
  everything that a change affects.
- **Negative**: contributors need pnpm; the root README must document setup.
- **Follow-ups**: CI workflow (GitHub Actions) running `turbo lint test typecheck`.
