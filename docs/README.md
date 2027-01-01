# WonMyo Documentation

| Document | What it answers |
|---|---|
| [FEATURES.md](FEATURES.md) | **What** are we building, and in which phase? |
| [ARCHITECTURE.md](ARCHITECTURE.md) | **Where** does everything live, and how do the parts fit together? |
| [adr/](adr/) | **Why** did we make each key technical decision? |
| [design/](design/) | **How** does a specific part work in detail? |

## Architecture Decision Records

| # | Decision | Status |
|---|---|---|
| [0001](adr/0001-react-native-expo.md) | React Native + Expo and TypeScript for the app | Accepted |
| [0002](adr/0002-local-first-sqlite-drizzle.md) | Local-first storage with SQLite and Drizzle | Accepted |
| [0003](adr/0003-monorepo-pnpm-turborepo.md) | Monorepo with pnpm workspaces and Turborepo | Accepted |
| [0004](adr/0004-ai-via-external-apps.md) | AI via external apps and MCP, no built-in LLM | Accepted |
| [0005](adr/0005-store-weight-in-kg.md) | Store weights in kg, convert for display | Accepted, amended by 0007 |
| [0006](adr/0006-exercise-id-slugs.md) | Slug IDs for built-in exercises, `custom:<uuid>` for user ones | Accepted |
| [0007](adr/0007-weight-display.md) | Show weights as entered; AI summary in the user's unit | Accepted |

New ADRs start from [0000-template.md](adr/0000-template.md).

## Design documents

| Document | Status |
|---|---|
| [data-model.md](design/data-model.md) | Draft |
| [calculations.md](design/calculations.md) | Draft |
| [exercise-library.md](design/exercise-library.md) | Draft |
| [workout-session.md](design/workout-session.md) | Draft |
| [screens.md](design/screens.md) | Draft |
| [export-schema.md](design/export-schema.md) | Draft |
| [ai-export.md](design/ai-export.md) | Draft |
| `design/sync-protocol.md` | Planned (Phase 3) |
| `design/mcp-server.md` | Planned (server) |

## Proposing a change

1. For small changes, open an issue or a GitHub Discussion.
2. For a significant technical decision, open a PR adding an ADR with status
   "Proposed".
3. For a large feature, open a PR adding a design document in `design/`
   before writing code.
