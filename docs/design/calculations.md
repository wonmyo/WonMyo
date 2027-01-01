# Design: Calculations

- **Status**: Draft
- **Last updated**: 2027-01-01
- **Related**: [FEATURES.md](../FEATURES.md),
  [ARCHITECTURE.md](../ARCHITECTURE.md),
  [data-model.md](data-model.md),
  [ADR 0005](../adr/0005-store-weight-in-kg.md)

## 1. Context and scope

This document defines every number WonMyo derives from the workout logs. It is
the specification for `packages/core`. If another document disagrees on a
formula, this one is right.

### Goals

- One exact definition per number, so the app, the server and exports agree.
- Cover the exercise charts and the "Ask AI" summary, both **[M]**. The summary
  needs muscle volume, PRs and stalled exercises, so these **calculations** are
  part of the MVP even though their **screens** come in Phases 2 and 3.
- State what happens with missing data instead of guessing a value.

### Non-goals

- Imbalance, recovery and deload rules (Phase 3).
- Progression suggestions (Phase 3).
- The layout of the AI summary (see [ai-export.md](ai-export.md)).

## 2. General rules

1. **Pure functions.** Input goes in as arguments, including "now". Nothing
   reads the database or the clock.
2. **Kilograms only.** Conversion to lb happens on display.
3. **No rounding inside calculations.** Only the display rounds.
4. **Missing is not zero.** A value that cannot be calculated is `null` and is
   shown as "–", never as 0.
5. **Current mapping applies to all history.** If a muscle mapping is changed,
   past muscle statistics change with it.

## 3. Which data counts

A **counted session** is not deleted and not still in progress. A session is in
progress when `source = 'live'` and `ended_at` is null. A manual session
without a duration also has no `ended_at`, but it does count.

A **counted set** belongs to a counted session and meets all of these:

- neither the set nor its `session_exercises` row is deleted
- `is_completed = 1`; sets logged after the fact are saved as completed
- `reps ≥ 1`
- `set_type` is not `warmup`

Sets of a deleted custom exercise still count
([data-model.md §4.1](data-model.md#41-reference-data-bundled-with-the-app)).

### Days and weeks

- A session belongs to the local day on which it **started**, even if it ends
  after midnight.
- Local time is `started_at + tz_offset_min × 60 000`, where `tz_offset_min` is
  the offset **east** of UTC (Seoul is `+540`).
- A week runs from Monday to Sunday.

## 4. What the entered weight means

The same number in the weight field means different things for a barbell, a pair
of dumbbells and a pull-up. Two properties of the exercise settle this.

**`load_type`**

| Value | `weight_kg` is | Example |
|---|---|---|
| `external` | The weight lifted | Bench press, curl |
| `bodyweight` | Weight **added** to the body; null if none | Pull-up, dip |
| `assisted` | The **help** given by the machine or band | Assisted pull-up |

**`volume_factor`** is `1`, `2` or `4`: how many times the entered weight is
moved for each entered rep.

| Exercise | The user enters | `volume_factor` |
|---|---|---|
| One weight for both sides: barbell, machine, cable, or a dumbbell held in both hands | Total weight, reps | 1 |
| Two dumbbells or two cable handles together | Weight of **one** side, reps | 2 |
| One side at a time | Weight used, reps **per side** | 2 |
| Two dumbbells, one leg at a time (split squat, lunge) | Weight of **one** dumbbell, reps **per side** | 4 |

People therefore enter what is printed on the dumbbell and what they count in
their head. Doing both sides is logged as one set.

## 5. Formulas

### 5.1 Set volume

```
volume(set) = weight_kg × reps × volume_factor
```

Only for `load_type = external` with a weight; otherwise `null`. Added weight
alone would make ten weighted pull-ups look like almost no work, so bodyweight
and assisted exercises show sets and reps until body weight is recorded
(Phase 2).

**Session volume** of an exercise is the sum of its non-null set volumes, or
`null` if there are none.

**Totals of a workout**, as shown in the summary and the history:

- Volume: the sum of the non-null session volumes of its exercises, or `null`
  if there are none. Bodyweight and assisted exercises are therefore not in it.
- Sets: the number of counted sets that are not drops, as in §5.4.

### 5.2 Estimated 1RM

| Reps | Result |
|---|---|
| 1 | `weight_kg` |
| 2–12 | `weight_kg × (1 + reps / 30)` (Epley) |
| 13 or more | `null`: the estimate becomes too unreliable |

- Only for `load_type = external` with a weight.
- Drops are **not** used. They are done tired, so the estimate would be too low.
  For an exercise done with 15 reps and a drop of 10, it would even be the only
  value and could lie below the weight actually lifted.
- It uses the entered weight without `volume_factor`. For dumbbells the result
  is the 1RM per dumbbell, which is the number the user can act on.
- RPE and RIR are **not** used. Otherwise the chart would jump whenever someone
  forgets to enter them.

An exercise's value for a session is the highest of its counted sets that are not
drops.

### 5.3 Top weight

| `load_type` | Top value of a session |
|---|---|
| `external` | Highest `weight_kg` |
| `bodyweight` | Highest added weight; without added weight, the most reps |
| `assisted` | Lowest help: less is better |

Added weight and reps cannot share an axis. The charts of a `bodyweight`
exercise are therefore two separate series: the highest added weight, and the
most reps in a set without added weight. A session can have a value in both.

### 5.4 Sets and volume per muscle

```
sets(muscle)   = Σ counted sets that are not drops × mapping weight
volume(muscle) = Σ volume(set) × mapping weight
```

- The mapping weight is `exercise_muscles.weight`, by default 1.0 for primary
  and 0.5 for secondary muscles.
- A drop adds to volume but not to the set count. A working set followed by two
  drops is **one** set, not three.
- Bodyweight and assisted sets count as sets and add no volume. Screens should
  lead with the set count, because it covers every exercise.

### 5.5 Effort

The user enters RPE or RIR, and only the entered one is stored. For
comparison, `RIR = 10 − RPE`. If neither was entered, effort is `null`.

### 5.6 Personal records

| Record | Definition |
|---|---|
| nRM for n = 1, 3, 5, 10 | Heaviest `weight_kg` lifted for **at least** n reps |
| Best estimated 1RM | Highest value from §5.2 |
| Best session volume | Highest session volume from §5.1 |

- Records exist for `external` exercises only. For `bodyweight` exercises the
  record is the most reps in one set without added weight.
- Sessions are compared in order of `started_at`. A record is **beaten** when a
  later value is higher by more than 0.01 kg, which absorbs lb conversion
  noise.
- The first value ever logged is a baseline and is not announced as a PR.
- Editing, deleting or adding a past session recalculates the records.

### 5.7 Stalled exercises

Compares the best estimated 1RM of two periods, counted back from "now":

- **recent**: the last 28 days
- **previous**: the 56 days before that

| Result | Condition |
|---|---|
| `not_enough_data` | Fewer than 3 sessions with an estimated 1RM in either period |
| `stalled` | Best recent value is less than 1% above the best previous value |
| `progressing` | Anything else |

- The periods do not depend on the time range chosen in "Ask AI".
- A decline is also reported as `stalled`. A planned deload or a diet can cause
  this, so the app describes it as "no recent progress", not as a problem.
- The numbers 28, 56, 3 and 1% are starting values chosen by judgement. They
  are named constants in `core`, to be adjusted with real logs.

### 5.8 Trend for the AI summary

For each exercise, the best estimated 1RM of each week in the chosen range.
Weeks without a value are left out, not filled in. The change is the last
weekly value minus the first, or `null` with fewer than two values. It is shown in
percent of the first value.

### 5.9 Time range of the AI summary

- "The last N weeks" are the N **complete** weeks before the current week, plus
  the current week so far.
- Weeks before the user's first workout are left out.
- **Averages per week** use the complete weeks only, including weeks without
  training. Without a complete week, they are `null`.
- **New records** of a range compare the best value within it with the best
  value before it. If there is none before it, the first value ever logged
  takes its place. The rule of 0.01 kg from §5.6 applies.

## 6. Worked examples

These become unit tests. Results are rounded here only for reading.

**A. Barbell bench press** (`external`, factor 1; chest 1.0, triceps 0.5)

| Set | Type | Weight × reps | Volume | Estimated 1RM |
|---|---|---|---|---|
| 1 | warmup | 60 × 10 | not counted | not counted |
| 2 | working | 100 × 5 | 500 | 116.67 |
| 3 | working | 100 × 5 | 500 | 116.67 |
| 4 | drop | 80 × 6 | 480 | not used |

- Session volume 1480 kg, top weight 100 kg, estimated 1RM 116.67 kg
- Chest: 2 sets, 1480 kg. Triceps: 1 set, 740 kg.

**B. Dumbbell bench press** (`external`, factor 2): 30 kg × 10

- Volume 600 kg, estimated 1RM 40 kg per dumbbell

**C. Pull-up** (`bodyweight`): 8 reps with 10 kg added

- Volume `null`, estimated 1RM `null`, top added weight 10 kg, 1 set

**D. Edge cases**

| Input | Result |
|---|---|
| 100 kg × 1 | Estimated 1RM 100 |
| 60 kg × 12 | Estimated 1RM 84 |
| 60 kg × 13 | Volume 780, estimated 1RM `null` |
| Session with warm-ups only | Session volume `null`, 0 sets |
| Best 100 kg, then 100.5 kg (+0.5%) | `stalled`, if both periods have 3 sessions |
| Best 100 kg, then 102.5 kg (+2.5%) | `progressing`, if both periods have 3 sessions |

## 7. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| C1 | Drops in the set count | A working set and its drops are one set; drops still add volume (§5.4) | Proposed |
| C2 | Two dumbbells and one-sided exercises (data model D4) | Enter per dumbbell or per side; `volume_factor` multiplies the volume (§4) | Proposed |
| C3 | Bodyweight exercises (data model D5) | `load_type`; no kg volume until body weight is recorded (§4, §5.1) | Proposed |
| C4 | RPE and RIR (data model D3) | Store what was entered, convert when comparing (§5.5) | Proposed |
| C5 | Stall thresholds | 28 and 56 days, 3 sessions, 1% (§5.7) | Proposed, to be tuned |
| C6 | Start of the week | Monday for everyone; could become a setting | Proposed |
| C7 | Volume of bodyweight exercises in Phase 2 | Which share of body weight counts (a push-up moves less than a pull-up), and which body weight applies to old sessions | Open (Phase 2) |
| C8 | Drops and the estimated 1RM | Not used (§5.2) | Proposed |
