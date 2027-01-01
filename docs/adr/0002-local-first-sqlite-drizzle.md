# 0002. Local-first storage with SQLite and Drizzle ORM

- **Status**: Accepted
- **Date**: 2026-12-13

## Context

A core principle of WonMyo is **local-first**: the app must be fully
functional offline and must not require any server. Data is relational
(sessions → exercises → sets, exercises ↔ muscles) and analytics need
aggregate queries (weekly volume per muscle, PRs, 1RM trends).

Later phases add optional sync with a self-hosted server that also uses
SQLite, with conflict resolution based on UUIDs, modification timestamps
and deletion markers (`FEATURES.md` §8).

## Decision

- Store all user data in an on-device **SQLite** database via `expo-sqlite`.
- Access it through **Drizzle ORM**; schema and migrations are generated with
  `drizzle-kit` and bundled into the app.
- The device database is the **source of truth**. A server, if configured,
  is a sync peer, never a requirement.
- Every syncable table is designed for sync from day one (see
  [data-model.md](../design/data-model.md)):
  - `id` is a client-generated UUID (v7, time-ordered). Exceptions: custom
    exercises use `custom:<uuid>` ([ADR 0006](0006-exercise-id-slugs.md)), and
    tables that describe an exercise (`exercise_muscles`,
    `exercise_preferences`) are keyed by the IDs they refer to.
  - `created_at`, `updated_at` (UTC epoch milliseconds).
  - `deleted_at` soft-delete marker (tombstone) instead of hard deletes.
- Small, non-relational settings (units, theme, language) are stored in a
  key-value store (MMKV), not in SQLite.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **SQLite + Drizzle** | Relational, fast aggregates, same engine as server, typed queries, migrations | ORM adds a dependency |
| Raw `expo-sqlite` SQL | No dependency | No types, hand-written migrations |
| WatermelonDB | Built-in sync primitives | Own sync protocol, heavier, smaller community, harder to share schema with server |
| Realm / Atlas Device SDK | Object model, sync | Device Sync deprecated by MongoDB; vendor lock-in |
| AsyncStorage / MMKV only | Simple | No queries; analytics would load everything in memory |

## Consequences

- **Positive**
  - Same database engine and ORM on app and server; table definitions can
    live in shared code.
  - Sync can be added in Phase 3 without migrating existing data.
- **Negative**
  - Queries must filter `deleted_at IS NULL` by default; we will provide
    helpers to avoid mistakes. The exception is reading past logs, which must
    still find exercises deleted since.
  - Tombstones grow the database slightly; a compaction policy is needed once
    sync exists.
- **Follow-ups**
  - Define the export format and `schema_version` policy (`design/export-schema.md`).
