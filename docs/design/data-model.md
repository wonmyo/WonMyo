# Design: Data Model

- **Status**: Draft
- **Last updated**: 2027-01-02
- **Related**: [FEATURES.md](../FEATURES.md),
  [calculations.md](calculations.md),
  [exercise-library.md](exercise-library.md),
  [workout-session.md](workout-session.md),
  [ADR 0002](../adr/0002-local-first-sqlite-drizzle.md),
  [ADR 0005](../adr/0005-store-weight-in-kg.md),
  [ADR 0006](../adr/0006-exercise-id-slugs.md)

## 1. Context and scope

This document defines the on-device SQLite schema for the MVP, designed so
that Phase 2 analytics and Phase 3 server sync can be added **without
migrating existing data**. The same table definitions (Drizzle, in
`packages/db`) are reused by the self-hosted server.

### Goals

- Cover every **[M]** feature in `FEATURES.md`: live and retroactive logging,
  editing sessions, set types, notes, routines, exercise library with muscle
  weights, custom exercises, charts and calendar, export.
- Make every user-owned row syncable from day one.
- Keep derived data (volume, PRs, e1RM) **recomputable** from raw logs, so
  that editing a past session always yields correct statistics.

### Non-goals

- Sync protocol details (see `sync-protocol.md`, Phase 3).
- Public export format (see [export-schema.md](export-schema.md)); it is derived from, but not
  identical to, this schema.
- Body measurements and progress photos (Phase 2; sketched in §7).

## 2. Conventions

| Topic | Rule |
|---|---|
| Primary keys | User data: client-generated **UUID v7** as `TEXT`. Built-in reference data: fixed slugs (ADR 0006). Exceptions: `exercise_muscles` and `exercise_preferences` are keyed by what they describe, so two devices editing the same item change the same row. |
| Sync columns | Every user-owned table has `created_at`, `updated_at`, `deleted_at` (nullable). |
| Timestamps | UTC epoch **milliseconds**, `INTEGER`. |
| Local day | Sessions store `tz_offset_min` so the calendar shows the day the user actually trained, even after travel. |
| Deletes | Soft delete: set `deleted_at` (tombstone). Children are soft-deleted with their parent in the same transaction. Exception: deleting a custom exercise keeps its muscle mappings and logs (§4.1). |
| Weight | `weight_kg REAL` only (ADR 0005). |
| Ordering | Explicit `position INTEGER` columns; no reliance on insertion order. |
| Enums | Stored as `TEXT` with a `CHECK` constraint; values defined once in `packages/core`. |
| Naming | `snake_case` tables and columns, plural table names. |

## 3. Entity-relationship diagram

```mermaid
erDiagram
    MUSCLES ||--o{ EXERCISE_MUSCLES : "targeted by"
    EXERCISES ||--o{ EXERCISE_MUSCLES : "works"
    EXERCISES ||--o| EXERCISE_PREFERENCES : "has"
    EXERCISES ||--o{ SESSION_EXERCISES : "performed as"
    EXERCISES ||--o{ ROUTINE_EXERCISES : "planned as"
    ROUTINES ||--o{ ROUTINE_EXERCISES : "contains"
    ROUTINE_EXERCISES ||--o{ ROUTINE_SETS : "contains"
    ROUTINES |o--o{ WORKOUT_SESSIONS : "started from"
    WORKOUT_SESSIONS ||--o{ SESSION_EXERCISES : "contains"
    SESSION_EXERCISES ||--o{ SETS : "contains"

    MUSCLES {
        text id PK "slug, e.g. quads"
        text name_en
        text name_ko
        text body_side "front, back or both"
        text region "upper, lower, core"
    }
    EXERCISES {
        text id PK "slug or custom:uuid"
        text name_en
        text name_ko
        text equipment
        text movement_pattern
        text load_type "external, bodyweight or assisted"
        int volume_factor "1, 2 or 4"
        text aliases "JSON array of search words"
        int is_custom
        int is_deprecated
        int created_at
        int updated_at
        int deleted_at
    }
    EXERCISE_MUSCLES {
        text exercise_id PK, FK
        text muscle_id PK, FK
        text role "primary or secondary"
        real weight "1.0 or 0.5"
        int created_at
        int updated_at
        int deleted_at
    }
    EXERCISE_PREFERENCES {
        text exercise_id PK, FK
        int default_rest_sec
        text notes
        int created_at
        int updated_at
        int deleted_at
    }
    WORKOUT_SESSIONS {
        text id PK
        text routine_id FK
        int started_at
        int ended_at
        int duration_sec
        int tz_offset_min
        text source "live or manual"
        text notes
        int created_at
        int updated_at
        int deleted_at
    }
    SESSION_EXERCISES {
        text id PK
        text session_id FK
        text exercise_id FK
        text routine_exercise_id FK "origin, may be null"
        int position
        text superset_group
        int rest_sec
        text notes
        int created_at
        int updated_at
        int deleted_at
    }
    SETS {
        text id PK
        text session_exercise_id FK
        text routine_set_id FK "origin, may be null"
        int position
        text set_type
        real weight_kg
        int reps
        real rpe
        int rir
        int is_completed
        int completed_at
        text notes
        int created_at
        int updated_at
        int deleted_at
    }
    ROUTINES {
        text id PK
        text name
        text notes
        int position
        int created_at
        int updated_at
        int deleted_at
    }
    ROUTINE_EXERCISES {
        text id PK
        text routine_id FK
        text exercise_id FK
        int position
        text superset_group
        int rest_sec
        text notes
        int created_at
        int updated_at
        int deleted_at
    }
    ROUTINE_SETS {
        text id PK
        text routine_exercise_id FK
        int position
        text set_type
        real target_weight_kg
        int target_reps_min
        int target_reps_max
        real target_rpe
        int created_at
        int updated_at
        int deleted_at
    }
```

## 4. Tables

### 4.1 Reference data (bundled with the app)

**`muscles`**: closed list shipped with the app; not user-editable and not
synced. `body_side` drives the front/back heatmap (Phase 2).

**`exercises`**: one table for built-in and custom exercises.

- Built-in rows are seeded from `packages/exercises` and updated at launch when
  the bundled dataset version has changed (upsert by slug,
  [exercise-library.md §7](exercise-library.md#7-updating-the-library)).
  They are never synced; the sync columns stay null.
- Custom rows have `id = custom:<uuid>`, `is_custom = 1`, and are synced.
- `equipment`: `barbell | dumbbell | machine | cable | bodyweight | other`.
- `movement_pattern`: `push | pull | hinge | squat | other`.
- `load_type`: `external | bodyweight | assisted` and `volume_factor`: `1 | 2 | 4`
  define what the entered weight means
  ([calculations.md §4](calculations.md#4-what-the-entered-weight-means)).
  Custom exercises default to `external` and `1`.
- `aliases` holds extra search words for built-in exercises; null for custom ones.
- Custom exercises have a name in one language only, so either `name_en` or
  `name_ko` may be null, but not both.

**`exercise_muscles`**: muscle mapping with weights. Built-in mappings come
from the dataset; custom exercises get mappings entered by the user. The
`weight` column (default primary `1.0`, secondary `0.5`) feeds per-muscle set
counts and volume.

- Mappings of custom exercises are user data: they are synced and use the sync
  columns. Mappings of built-in exercises are not synced and leave them null,
  as in `exercises`.
- Removing a muscle from a custom exercise sets `deleted_at`. Adding it again
  clears `deleted_at` on the same row, because the key
  `(exercise_id, muscle_id)` is already taken.

**Deleting a custom exercise** must not change past statistics:

- Only the `exercises` row gets `deleted_at`. Its muscle mappings and the
  logs that use it stay as they are.
- It is removed from routines in the same transaction, after the user confirms
  ([workout-session.md §9](workout-session.md#9-deleted-exercises)).
- The exercise disappears from the library, search and exercise pickers.
- Past sessions, charts and muscle statistics still read the deleted exercise,
  for both its name and its mappings. Mappings the user removed individually
  stay excluded.

**`exercise_preferences`**: per-user settings for any exercise, including
built-ins, e.g. the default rest time. Kept separate so that dataset updates
never overwrite user preferences.

### 4.2 Workout logs

**`workout_sessions`**

| Column | Notes |
|---|---|
| `started_at` | Required. For retroactive logs, the date and time the user picked. |
| `ended_at` | Null while a live session is in progress, and for manual sessions without a duration. |
| `duration_sec` | Live: computed on finish. Manual: entered or null ("not recorded"). |
| `source` | `live` or `manual` (retroactive). Lets analytics ignore rest-timer data for manual sessions. |
| `routine_id` | Routine the session started from, if any. Nullable; the routine may be deleted later. |

At most one session may have `source = 'live' AND ended_at IS NULL` at a
time (enforced in the repository layer). This allows recovering an
in-progress workout after the app is killed.

**`session_exercises`**: an exercise performed in a session.

- `superset_group`: exercises in the same session that share this value form
  a superset (see §6, decision D1).
- `rest_sec`: rest time used in this workout, fixed when the exercise is added.
- `routine_exercise_id`, and `routine_set_id` on `sets`, name the routine row
  this one was copied from. They are null for anything added by hand, and may
  point to a row that has been deleted since.

**`sets`**

| Column | Notes |
|---|---|
| `set_type` | `warmup`, `working`, `drop` or `failure`. |
| `weight_kg` | Stored in kg. Weight lifted, added to the body, or help given, depending on the `load_type` of the exercise. Null for bodyweight sets without added weight. |
| `reps` | Required for a completed set. |
| `rpe`, `rir` | Both nullable; the user's chosen scale is filled in, the other left null. A `CHECK` allows at most one of them (see D3). |
| `is_completed`, `completed_at` | A live set is planned first (prefilled from routine or previous session), then completed. `completed_at` starts the rest timer. In manual sessions every saved set has `is_completed = 1` and `completed_at` null, so it counts in statistics. |

### 4.3 Routines

**`routines`**, **`routine_exercises`**, **`routine_sets`** mirror the
log structure but hold **targets** instead of results, so a routine can be
turned into a planned session by copying rows.

When a workout started from a routine is finished, the user chooses whether
to write the changes back to the routine (`FEATURES.md` §3). Write-back
updates matching rows in place, in one transaction, and keeps target rep ranges
([workout-session.md §7](workout-session.md#7-finishing)).

### 4.4 Local tables

These belong to one device. They have no sync columns and are never synced or
exported.

**`session_drafts`**: the unfinished entry or edit of a past workout, at most
one row: `id`, `session_id` (null for a new workout), `payload` (JSON),
`updated_at`. See
[workout-session.md §8](workout-session.md#8-past-and-edited-workouts).

## 5. Derived data

Derived values are **never the source of truth**. They are computed by pure
functions in `packages/core` from the tables above. The formulas are defined in
[calculations.md](calculations.md) and are not repeated here.

| Value | Storage |
|---|---|
| Volume, estimated 1RM, sets and volume per muscle, stalled exercises | Computed on read |
| PRs | Computed on read in the MVP. Phase 2 may add a `pr_cache` table for notifications, rebuilt for affected exercises after any edit or delete; not synced |

Required indexes for charts and the calendar:

- `workout_sessions(started_at)` where `deleted_at IS NULL`
- `session_exercises(exercise_id, session_id)`
- `sets(session_exercise_id, position)`

"Previous record for the same exercise" (§1 of `FEATURES.md`) comes from the
latest finished session that started before the current one and has a counted
set of that exercise
([workout-session.md §3](workout-session.md#suggested-values)).

## 6. Design decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| D1 | Supersets | A superset links **exercises**, not single sets, so it is not a set type. Model it as `superset_group` on `session_exercises` / `routine_exercises`; set types stay `warmup / working / drop / failure`. | Proposed |
| D2 | Drop sets | Each drop is a separate `sets` row with `set_type = drop`, following the working set it belongs to. | Proposed |
| D3 | RPE vs RIR | Store whichever the user entered. Convert only when comparing (calculations C4). Alternative: store only RPE. | Proposed |
| D4 | Unilateral exercises | Enter reps per side; `exercises.volume_factor` multiplies the volume (calculations C2). | Proposed |
| D5 | Bodyweight exercises | `exercises.load_type`; sets and reps only until body weight is recorded (calculations C3). | Proposed |
| D6 | UUID generation | `toUuidV7` in `packages/core` puts the time into a random UUID v4. The app gets that one from the system through `expo`, so `expo-crypto` is not needed. | Accepted |
| D7 | Tombstone cleanup | Hard-delete tombstones older than N days when sync is off; when sync is on, only after the server has acknowledged them. In both cases, keep a deleted exercise or routine as long as any log refers to it. | Open (Phase 3) |

## 7. Future tables (not in MVP)

- `body_measurements` (Phase 2): `id, measured_at, kind, value, unit`, plus sync columns.
- `progress_photos` (Phase 2): metadata only; files stay in app storage and
  are excluded from exports unless enabled.
- `programs`, `program_days` (Phase 2): weekly split programs referencing routines.
- `sync_state` (Phase 3): last sync cursor per server; not synced itself.

## 8. Migrations

- Migrations are generated by `drizzle-kit` into `packages/db/migrations` and
  bundled as one TypeScript module; applied on app start before any screen
  loads. CI fails when a table was changed without a migration.
- Foreign keys are checked at all times except while migrations run, because
  SQLite has to rebuild a table for some changes.
- Migrations are **forward-only**. A failed migration leaves the previous
  database untouched (run inside a transaction). The app then offers a copy of
  the SQLite file, because the JSON export expects the new tables
  ([export-schema.md §9](export-schema.md#9-writing-the-file)).
- Any change to a synced table must remain readable by the previous app
  version's export importer, or bump `schema_version`
  ([export-schema.md §5](export-schema.md#5-versions)).
