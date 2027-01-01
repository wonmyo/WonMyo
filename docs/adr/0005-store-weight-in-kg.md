# 0005. Store all weights in kilograms; convert only for display

- **Status**: Accepted, amended by [0007](0007-weight-display.md)
- **Date**: 2026-12-13

## Context

Users choose kg or lb (`FEATURES.md` §6). Statistics, PRs and per-muscle
volume compare sets across time; a user may switch units, and exported data
is read by other tools and the server. Mixing units in storage would make
every calculation unit-aware and error-prone.

## Decision

- All weights are stored in **kilograms** as `REAL` (`weight_kg`).
- The unit preference affects **input and display only**. Input in lb is
  converted with `1 lb = 0.45359237 kg` and stored without rounding.
- Display rounds to the active unit's increment (e.g. 0.5 kg or 1 lb by default).
- Exports always use kilograms, with field names that include the unit
  (`weight_kg`). The export header records the user's display unit for
  convenience.
- Stepper increments are unit-specific (e.g. ±2.5 kg or ±5 lb), stored as a
  setting.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **Store kg, convert for display** | One unit everywhere in logic and data | lb users may see tiny rounding differences after round trips |
| Store value + unit per set | Exact original entry preserved | Every calculation must convert; easy to introduce bugs |
| Store in grams as integer | No floating point | Awkward for lb conversions; little real benefit |

## Consequences

- **Positive**: calculations in `packages/core` never deal with units.
- **Negative**: a set entered as 225 lb is stored as 102.0582… kg; display
  must round consistently so it shows 225 lb again. Covered by unit tests.
