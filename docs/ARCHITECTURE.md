# Architecture

- **Status**: Draft
- **Last updated**: 2027-01-01

This document is a map of WonMyo: which parts exist, what each one is
responsible for, and the rules that keep them apart. Read it before your
first contribution.

It covers only what changes rarely. For features and phases see
[FEATURES.md](FEATURES.md), for the reasons behind decisions see the
[ADRs](README.md#architecture-decision-records), and for details of one part
see [design/](design/).

> **Note**: The code has only just begun. This describes the structure we are
> building towards: `packages/schema` and `apps/server` contain only a README
> so far. Phases (**[M]**, **[2]**, **[3]**) are those of
> `FEATURES.md`.

## 1. System overview

WonMyo is a mobile app that works on its own. Everything outside the app is
optional and is used only when the user chooses to.

```mermaid
flowchart LR
    user([User])

    subgraph phone["User's phone"]
        app["WonMyo app<br/>React Native + Expo"]
        db[("SQLite<br/>source of truth")]
        app <--> db
    end

    subgraph host["User's own server (optional)"]
        server["WonMyo server<br/>sync API + MCP"]
        sdb[("SQLite")]
        server <--> sdb
    end

    ai["AI app of the user's choice"]
    files["JSON / CSV files"]

    user --> app
    app -->|"summary via clipboard or share sheet"| ai
    app -->|"export"| files
    app <-.->|"sync, Phase 3"| server
    ai -.->|"MCP tools"| server
```

| Part | Responsibility | Required? |
|---|---|---|
| **App** | Logging, routines, analytics, export. Fully functional offline. | Yes |
| **Server** | Keeps a synced copy of the data and exposes it to AI assistants over MCP. | No |
| **AI app** | Reads a summary the user hands over, or queries the user's server. WonMyo never calls an AI API itself. | No |

There is no WonMyo cloud: the project operates no backend and holds no user
data.

## 2. Repository layout

One pnpm + Turborepo monorepo ([ADR 0003](adr/0003-monorepo-pnpm-turborepo.md)).

| Path | Contains | Look here when you want to |
|---|---|---|
| `apps/mobile` | Expo app: screens, UI state, device integration | Change anything the user sees |
| `apps/server` | Hono sync API and MCP server, Docker image | Work on sync or MCP tools |
| `packages/core` | Domain types, enums, Zod schemas, all calculations, "Ask AI" templates | Change a formula, a data type or an AI question |
| `packages/db` | Drizzle table definitions, migrations, loading of the built-in exercises | Change what is stored |
| `packages/schema` | Public JSON Schema files, generated from `core` | Check the export format |
| `packages/exercises` | Built-in exercises, muscles and their mapping | Add or correct an exercise |
| `packages/config` | Shared TypeScript, ESLint and Prettier settings | Change tooling |

### Dependency direction

An arrow means "imports". Anything not drawn here is not allowed.
`packages/config` is left out because every package uses it.

```mermaid
flowchart TD
    mobile["apps/mobile"]
    server["apps/server"]
    db["packages/db"]
    exercises["packages/exercises"]
    schema["packages/schema"]
    core["packages/core"]

    mobile --> db
    mobile --> exercises
    mobile --> core
    server --> db
    server --> exercises
    server --> core
    db --> core
    exercises --> core
    schema -->|"generated from"| core
```

`packages/core` sits at the bottom and imports no other workspace package.

## 3. Inside the app

```mermaid
flowchart TD
    screens["Screens and components<br/>Expo Router"]
    state["UI state<br/>Zustand"]
    usecases["Use cases<br/>finish workout, export, ask AI"]
    repos["Repositories<br/>the only code that runs queries"]
    platform["Platform adapters<br/>notifications, haptics, share, files"]
    core["packages/core"]
    sqlite[("SQLite")]
    mmkv[("MMKV settings")]

    screens --> state
    screens --> usecases
    screens -->|"read"| repos
    usecases --> repos
    usecases --> platform
    usecases --> core
    screens --> core
    repos --> sqlite
    state --> mmkv
```

| Layer | Does | Does not |
|---|---|---|
| **Screens** | Render data, collect input, call use cases | Contain SQL or formulas |
| **UI state** | Hold short-lived state: open sheet, selected filter, running timer | Hold a second copy of workout data |
| **Use cases** | Carry out one user action, usually as one transaction | Know about React |
| **Repositories** | Read and write SQLite, hide soft-deleted rows, set `updated_at` | Calculate statistics |
| **Platform adapters** | Wrap Expo modules behind small interfaces so they can be faked in tests | Make product decisions |

The workout in progress is not part of the UI state. Its repository reads it
again after every write and tells the screens that show it, so they never
disagree with the database.

## 4. Key flows

### Logging a set [M]

```mermaid
sequenceDiagram
    actor U as User
    participant S as Workout screen
    participant C as Complete-set use case
    participant R as Repository
    participant N as Notifications

    U->>S: Tap "complete set"
    S->>C: Weight, reps, RPE or RIR
    C->>R: Save set with completed_at
    R-->>S: Updated session
    C->>N: Schedule alert at completed_at + rest time
    S->>S: Show countdown to that time
```

- Every change is written to SQLite immediately, so a workout survives the app
  being killed. On launch, a live session without `ended_at` is resumed.
- The rest timer is an **end time**, not a counter. JavaScript timers stop in
  the background, so the scheduled notification is what alerts the user.

Drop sets, supersets, recovery and finishing are described in
[workout-session.md](design/workout-session.md), the screens and the navigation
between them in [screens.md](design/screens.md).

### Viewing statistics [M]

Repositories load raw sets, `packages/core` turns them into volume, estimated
1RM and trends, and the screen draws the result. Statistics are not stored, so
editing or deleting an old session needs no repair step. If a calculation
becomes too slow, its result may be cached, but the cache must be rebuildable
from the logs. All formulas are defined in
[calculations.md](design/calculations.md).

### Asking an AI [M]

1. The user picks a time range and a prompt template.
2. `packages/core` computes a summary: volume per muscle, 1RM trends, PRs and
   stalled exercises.
3. Sensitive items the user has not enabled, such as notes, are removed.
4. The prompt and summary go to the clipboard or the share sheet.

Nothing leaves the phone before step 4, and step 4 is always a user action
([ADR 0004](adr/0004-ai-via-external-apps.md)). The text itself is described in
[ai-export.md](design/ai-export.md).

### Syncing [3]

The app and the server exchange changed rows, including deletion markers, and
resolve conflicts using UUIDs and modification timestamps. The app never waits
for the server: sync runs next to normal use, and a failure only means trying
again later. The protocol will be defined in `design/sync-protocol.md`.

## 5. Inside the server

The server is one process in one Docker image, meant for a single user or
household running it at home.

```mermaid
flowchart TD
    http["Sync API<br/>Hono"]
    mcph["MCP over Streamable HTTP"]
    stdio["MCP over stdio"]
    auth["Token check"]
    services["Services"]
    core["packages/core"]
    sqlite[("SQLite")]

    http --> auth
    mcph --> auth
    auth --> services
    stdio --> services
    services --> core
    services --> sqlite
```

- The sync API and the MCP tools share the same services, so both apply the
  same rules.
- All HTTP access needs a token. stdio is local to the machine and relies on
  its user account.
- MCP write tools are off by default.

## 6. Rules that must hold

A pull request that breaks one of these needs an ADR first.

1. **The app works without a network.** No feature marked [M] or [2] may
   require a server.
2. **The device database is the source of truth.** Statistics can always be
   recomputed from the raw logs.
3. **Formulas live only in `packages/core`.** The app, the server and exports
   must never disagree on a number.
4. **`packages/core` is pure TypeScript.** No React Native, Node-only APIs,
   database access or reading of the current time; pass such values in.
5. **Packages never import from apps.**
6. **Stored and exported weights are in kilograms**
   ([ADR 0005](adr/0005-store-weight-in-kg.md)). Only screens and the "Ask AI"
   text use the user's unit ([ADR 0007](adr/0007-weight-display.md)).
7. **User data is soft-deleted**, and only repositories deal with that
   ([ADR 0002](adr/0002-local-first-sqlite-drizzle.md)).
8. **Released exercise slugs are never renamed or reused**
   ([ADR 0006](adr/0006-exercise-id-slugs.md)).
9. **No data leaves the device without the user's action or opt-in.** This
   includes analytics and crash reports, which the MVP does not collect at all.

## 7. Cross-cutting concerns

| Concern | Approach |
|---|---|
| **Validation** | Zod schemas in `core` check everything that crosses a boundary: imported files, pasted AI responses, sync payloads, MCP input. |
| **Migrations** | Generated by Drizzle, bundled with the app, applied at launch before any screen loads. Forward-only. |
| **Languages** | UI text in Korean and English resource files. Exercise names come from the dataset, not from UI text. |
| **Privacy** | Notes are left out of the AI summary unless enabled. Data exports have a visible switch for them ([export-schema.md §6](design/export-schema.md#6-notes-and-privacy)). Logs and crash reports must not contain workout data. |
| **Secrets** | The server token is kept in the platform's secure storage, not in SQLite or MMKV. |
| **Errors** | Losing a logged set is the worst possible failure. A failed write is shown to the user, never ignored. |

## 8. Testing

| Level | Covers | Tool |
|---|---|---|
| Unit | Formulas, unit conversion and schemas in `core` | Vitest |
| Data | Repositories and migrations against a real SQLite database | Vitest |
| Component | Screens with faked platform adapters | Jest + React Native Testing Library |
| End-to-end | Main journeys: log a workout, edit it, export it | Maestro |

Most tests belong at the first two levels. Formulas need cases with known
results, because a wrong number is easy to miss on screen.

## 9. Open questions

| # | Question | Needed by |
|---|---|---|
| A1 | Can the app and the server share query code, or only table definitions? They use different SQLite drivers. | Server work |
| A2 | Can repository tests under Node stand in for `expo-sqlite`, or do some have to run on a device? | First repository |
| A3 | Is the server single-user, or does it need separate accounts for a household? The data model has no user column today. | `design/sync-protocol.md` |
| A4 | Which chart library? `victory-native` is the current candidate. | First chart |
| A5 | Can the MCP server ship before sync? Without sync it has data only if the user imports an export file. | `design/mcp-server.md` |
