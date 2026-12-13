# 0006. Stable slug IDs for built-in exercises, `custom:<uuid>` for user exercises

- **Status**: Proposed
- **Date**: 2026-12-13

## Context

Exercises are referenced by workout logs, routines, exports, prompt
summaries, the server and imports from other apps. The built-in exercise
database ships with the app and will be updated over time (new exercises,
corrected muscle mappings). Users can also create custom exercises.

IDs must therefore:

- Stay the same across app versions and devices.
- Be readable in exported JSON and AI prompts.
- Never collide between built-in and custom exercises.

## Decision

- **Built-in exercises** use a fixed, human-readable slug:
  lowercase ASCII, words separated by `-`, e.g. `barbell-bench-press`.
  A slug is **never renamed or reused** once released. If an exercise is
  removed, its slug stays reserved and is marked deprecated.
- **Custom exercises** use `custom:<uuid>`, e.g.
  `custom:01936f7e-4a3b-7c2d-9e1f-0a1b2c3d4e5f`.
- Display names are localized separately (`name_en`, `name_ko`); the slug is
  never shown as the primary label.
- Muscles also use fixed slugs (e.g. `chest`, `front-delts`, `quads`) from a
  closed list defined in `packages/exercises`.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Slugs + `custom:<uuid>`** | Stable, readable, no collisions, easy to diff | Slugs need a review rule to avoid bad names |
| UUIDs for everything | Uniform | Unreadable exports and prompts; built-in IDs must still be fixed per release |
| Auto-increment integers | Compact | Differ between devices; break sync and exports |
| IDs from the upstream dataset | No mapping work | Tied to an external project's naming and changes |

## Consequences

- **Positive**: exports and prompts are self-explanatory; updates to the
  built-in database never break existing logs.
- **Negative**: a CI check is needed to ensure no released slug is removed
  or renamed.
- **Follow-ups**: choose the openly licensed source dataset and record it in
  `NOTICE`; map its exercises to WonMyo slugs.
