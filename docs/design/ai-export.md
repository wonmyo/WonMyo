# Design: Ask AI Export

- **Status**: Draft
- **Last updated**: 2027-01-01
- **Related**: [FEATURES.md §7](../FEATURES.md#7-ai-integration-using-external-ai-apps),
  [ADR 0004](../adr/0004-ai-via-external-apps.md),
  [screens.md §4.4](screens.md#44-ask-ai),
  [calculations.md](calculations.md),
  [export-schema.md](export-schema.md)

## 1. Context and scope

WonMyo has no AI of its own. "Ask AI" builds a text from a question and a
summary of the user's training, and the user hands it to an AI app of their
choice. This document defines that text: what is in it, how it is written, and
how the questions are maintained.

### Goals

- The AI gets finished numbers and does not have to calculate.
- The user can read the whole text before handing it over, and understands it.
- It works with any AI app that accepts text, without an account or key in
  WonMyo.
- A new question can be contributed without changing app code.

### Non-goals

- The screen (see [screens.md §4.4](screens.md#44-ask-ai)).
- Importing an answer (Phase 2, prepared in §9).
- A complete copy of the data (see [export-schema.md](export-schema.md)).
- Judging answers. WonMyo never sees them.

## 2. How the text is built

```mermaid
flowchart LR
    logs[("Workout logs")] --> calc["Calculate summary<br/>packages/core"]
    choice["Time range, question,<br/>notes on or off"] --> calc
    calc --> text["Write as text<br/>packages/core"]
    template["Question template"] --> text
    text --> preview["Preview"]
    preview -->|"Copy or Share"| ai["AI app"]
```

1. `packages/core` calculates a summary object from the logs. Like every
   calculation, it takes "now" as an argument.
2. A second pure function turns the object and the chosen template into text.
3. The preview shows exactly this text. Copy and Share hand over the same
   string, unchanged.

Keeping the object separate from the text lets the MCP server offer the same
summary later without parsing text.

## 3. What the summary contains

| Section | Weekly review | Routine recommendation | Plateau analysis |
|---|---|---|---|
| Overview: period, workouts, average duration | Yes | Yes | Yes |
| Sets per muscle and week | Yes | Yes | Yes |
| Exercises: estimated 1RM, progress, latest sets | Yes | Yes | Yes |
| Estimated 1RM per week | No | No | Yes |
| New personal records | Yes | No | Yes |
| Current routines | No | Yes | No |
| Notes | If switched on | If switched on | If switched on |

All numbers are defined in [calculations.md](calculations.md), mainly
[§5.4](calculations.md#54-sets-and-volume-per-muscle) and
[§5.6 to §5.9](calculations.md#56-personal-records). The following points
concern the text only.

**Time range.** "Last 4 weeks" means four complete weeks plus the current one
so far. The current week is always marked as unfinished, because otherwise an
AI reads it as a decline.

**Muscles.** All 19 are listed, also those with 0 sets. What is not trained is
often the most useful information.

**Exercises**

- Sorted by number of sets. At most 20 are listed, and a line says how many are
  missing.
- "Latest sets" are the counted sets of the last workout with this exercise.
  The AI needs them to suggest a next weight.
- Progress is written as "progressing", "no recent progress" or "not enough
  data". For exercises without an estimated 1RM by design, such as pull-ups, it
  is "–".
- Names are in the app's language. If the weight is not the total, the name
  says so: "(per dumbbell)", "(added weight)", "(help)".

**Records.** If one weight is a record for several rep numbers, only the
highest is listed. They are worded as "Weight for 5+ reps", because "5RM"
suggests a tested maximum.

**Routines.** Name, exercises, sets and targets of every routine, at most 10.

**Notes.** Only notes of workouts, exercises and sets within the time range,
newest first. At most 20, each cut after 200 characters.

## 4. Format

The text is Markdown with tables. People can read it, AI apps understand it,
and it is shorter than JSON.

| Topic | Rule |
|---|---|
| Order | Question, rules, how to read the data, data |
| Unit | The user's display unit, named in the text (P2) |
| Rounding | As on screen ([screens.md §8](screens.md#8-rules-for-all-screens)), sets with one decimal |
| Changes | In percent, calculated from unrounded values |
| Missing values | "–", explained in the text; never 0 |
| Dates | Day and month; the period with year |
| Text written by the user | Names and notes: line breaks become spaces, and `\|` is escaped so that it cannot break a table |
| Empty sections | Left out, except the muscle table |

**Length**: the example in §5 has about 4,000 characters. The longest case, with
12 weeks, 20 exercises, 10 routines and 20 long notes, has about 20,000. The
text must stay below 25,000 characters, and a test checks this.

## 5. Example

Weekly review of the last 4 weeks for a fictional user, without notes. The
parts before "My training data" come from the template (§6).

```markdown
You are an experienced strength training coach. Review my training of the last
4 weeks. Structure your answer like this:

1. **Summary**: two or three sentences.
2. **What is going well**: up to three points, each with the numbers behind it.
3. **What to improve**: up to three points. Look at muscles with few sets
   compared to the others, and at exercises without recent progress.
4. **Next week**: up to three concrete changes with exercise, sets, reps and
   weight.

Rules for your answer:

- Use only the numbers below. They are already calculated, so do not
  recalculate them. Mark your own suggestions as suggestions.
- If the data is not enough for a conclusion, say so instead of guessing.
- The current week is not finished. Do not treat it as a decline.
- If I mention pain or an injury, do not diagnose it. Advise me to see a
  professional.
- Answer in English.

# My training data

How to read it:

- Weights are in kg. "–" means not available, not zero.
- Sets are completed sets without warm-ups. A set followed by drop sets counts
  as one. A muscle that only assists in an exercise gets half a set.
- Volume is weight × reps, with both dumbbells or both sides counted. Exercises
  with body weight have no volume.
- The estimated 1RM uses the Epley formula and sets of up to 12 reps, without
  drop sets.
- Progress compares the last 28 days with the 56 days before, whatever the
  period below is. An exercise can therefore have a new record early in the
  period and still show no recent progress.
- RIR means reps in reserve: how many more reps I could have done.

## Overview

- Period: 2026-11-30 to 2027-01-01. 4 complete weeks, plus the current week so far (from 2026-12-28).
- Workouts: 9, 2 per complete week
- Average duration: 61 min

## Sets per muscle and week

| Muscle | 30 Nov | 7 Dec | 14 Dec | 21 Dec | This week so far | Average | Average volume |
|---|---|---|---|---|---|---|---|
| Chest | 3 | 3 | 3 | 3 | 3 | 3 | 1,754 kg |
| Front delts | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 877 kg |
| Side delts | 2 | 2 | 2 | 2 | 2 | 2 | 724 kg |
| Rear delts | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Lats | 3 | 3 | 3 | 3 | 3 | 3 | – |
| Upper back | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | – |
| Traps | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Biceps | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | – |
| Triceps | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 877 kg |
| Forearms | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Abs | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Obliques | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Lower back | 2.5 | 2.5 | 2.5 | 2.5 | 0 | 2.5 | 1,430 kg |
| Quads | 3 | 3 | 3 | 3 | 0 | 3 | 1,500 kg |
| Hamstrings | 2 | 2 | 2 | 2 | 0 | 2 | 1,360 kg |
| Glutes | 5 | 5 | 5 | 5 | 0 | 5 | 2,860 kg |
| Adductors | 1.5 | 1.5 | 1.5 | 1.5 | 0 | 1.5 | 750 kg |
| Abductors | 0 | 0 | 0 | 0 | 0 | 0 | – |
| Calves | 0 | 0 | 0 | 0 | 0 | 0 | – |

## Exercises

| Exercise | Workouts | Sets | Estimated 1RM | Progress | Latest sets |
|---|---|---|---|---|---|
| Barbell Bench Press | 5 | 15 | 95 → 101.5 kg (+6.7%) | progressing | 28 Dec: 80×8 (RIR 2), 80×8 (RIR 1), 80×7 (RIR 1) |
| Pull-up | 5 | 15 | – | – | 28 Dec: 10 reps (RIR 1), 9 reps (RIR 1), 8 reps (RIR 0) |
| Barbell Back Squat | 4 | 12 | 116.5 → 116.5 kg (no change) | no recent progress | 24 Dec: 100×5 (RIR 1), 100×5 (RIR 1), 100×5 (RIR 0) |
| Dumbbell Lateral Raise (per dumbbell) | 5 | 10 | – | not enough data | 28 Dec: 10×15 (RIR 2), 10×14 (RIR 1), 6×12 drop |
| Barbell Romanian Deadlift | 4 | 8 | 107.5 → 107.5 kg (no change) | no recent progress | 24 Dec: 85×8 (RIR 2), 85×8 (RIR 2) |

## New personal records

| Exercise | Record | New | Before |
|---|---|---|---|
| Barbell Bench Press | Weight for 5+ reps | 80 kg | 75 kg |
| Barbell Bench Press | Best estimated 1RM | 101.5 kg | 95 kg |
| Barbell Bench Press | Best workout volume | 1,840 kg | 1,725 kg |
| Pull-up | Most reps | 10 | 9 |
| Barbell Romanian Deadlift | Weight for 5+ reps | 85 kg | 80 kg |
| Barbell Romanian Deadlift | Best estimated 1RM | 107.5 kg | 101.5 kg |
| Barbell Romanian Deadlift | Best workout volume | 1,360 kg | 1,280 kg |
```

## 6. Question templates

A template is one Markdown file in `packages/core/prompts`. It consists of a
header and text with placeholders.

| Placeholder | Replaced by |
|---|---|
| `{{weeks}}` | The chosen number of weeks |
| `{{language}}` | The app's language in English: "Korean" or "English" |
| `{{rules}}` | The shared rules (§6.1) |
| `{{data}}` | The explanation and the sections named in the header (§3) |

### 6.1 Shared rules

Every template includes them, so that they are corrected in one place.

```markdown
Rules for your answer:

- Use only the numbers below. They are already calculated, so do not
  recalculate them. Mark your own suggestions as suggestions.
- If the data is not enough for a conclusion, say so instead of guessing.
- The current week is not finished. Do not treat it as a decline.
- If I mention pain or an injury, do not diagnose it. Advise me to see a
  professional.
- Answer in {{language}}.
```

The explanation of the data is also shared. It names the unit and the effort
scale the user has chosen; it can be seen in the example in §5.

### 6.2 Weekly review

```markdown
---
id: weekly-review
title_en: Weekly review
title_ko: 주간 리뷰
sections: [overview, muscles, exercises, records]
---
You are an experienced strength training coach. Review my training of the last
{{weeks}} weeks. Structure your answer like this:

1. **Summary**: two or three sentences.
2. **What is going well**: up to three points, each with the numbers behind it.
3. **What to improve**: up to three points. Look at muscles with few sets
   compared to the others, and at exercises without recent progress.
4. **Next week**: up to three concrete changes with exercise, sets, reps and
   weight.

{{rules}}

{{data}}
```

### 6.3 Routine recommendation

The app does not know the user's goal, available days or injuries. The template
therefore makes the AI ask first instead of guessing.

```markdown
---
id: routine-recommendation
title_en: Routine recommendation
title_ko: 루틴 추천
sections: [overview, muscles, exercises, routines]
---
You are an experienced strength training coach. Suggest a weekly training
routine for me, based on my training of the last {{weeks}} weeks.

First ask me, in one message, for my goal, the days and the time I have per
week, my equipment, and any injuries. Wait for my answer. Then suggest the
routine:

1. **Routine**: a table for each training day with exercise, sets, rep range and
   starting weight. Take the starting weights from my latest sets.
2. **Sets per muscle**: how many sets a week each muscle gets, compared to now.
3. **Reasons**: what you changed from my current training and why.

Prefer exercises I already do, and name new ones as new.

{{rules}}

{{data}}
```

### 6.4 Plateau analysis

```markdown
---
id: plateau-analysis
title_en: Plateau analysis
title_ko: 정체 분석
sections: [overview, muscles, exercises, weekly_1rm, records]
---
You are an experienced strength training coach. Some of my exercises may have
stopped progressing. Look at those marked "no recent progress" in my training
of the last {{weeks}} weeks. If there are none, say so and stop there.

For each of them, at most three:

1. **What the data shows**: the course of the estimated 1RM, sets per week and
   how hard the sets were.
2. **Possible causes**: the most likely first. Say which ones the data supports
   and which are only possible, such as sleep, food or a planned easy phase.
3. **What to try**: one change for the next four weeks with sets, reps and
   weight, and how I will see whether it works.

{{rules}}

{{data}}
```

If no exercise is without progress, the text is still offered; the template
tells the AI to say so.

### 6.5 Language

In the MVP, the templates are in English and ask for an answer in the app's
language. Korean templates are planned for Phase 2 in `FEATURES.md`. Korean
users would then see an English question in the preview until Phase 2, which
weakens the goal that they understand what they hand over (P3).

### 6.6 Contributing a template

A pull request adds a file with a unique `id`, titles in Korean and English,
and only the sections and placeholders listed here. CI checks this and builds
the text with the example data. In the review:

- It asks for one clear thing and says what the answer should contain.
- It contains `{{rules}}` and `{{data}}`.
- It does not ask for diagnoses, diets or the use of substances.
- It was tried in at least two AI apps, with fictional data (§8).

## 7. Privacy

| Data | In the text? |
|---|---|
| Training numbers, exercise names, dates | Yes |
| Names of routines and custom exercises | Yes, they are written by the user and visible in the preview |
| Notes | Only if switched on. The switch keeps its last state and is off at first. |
| Times of day, name, device, IDs | Never |
| Body weight, measurements, photos (Phase 2) | Only if switched on, each separately |

The notice before the first use:

> This text contains your training data. If you paste or share it, it goes to
> the app you choose, and the rules of that provider apply. WonMyo itself sends
> nothing. AI answers can be wrong and are no medical advice.

- Accepting it is stored on the device together with a version number. If its
  meaning changes, it is shown again.
- After "Copy", the text is in the clipboard, where other apps may read it and
  where it may appear on the user's other devices. The app copies only when the
  button is tapped.
- WonMyo does not record whether, when or what was handed over.

### Handing over

- **Copy** confirms with "Copied. Paste it into your AI app."
- **Share** opens the share sheet with plain text, not a file. Closing it
  without choosing an app is not an error.
- The app does not open or recommend a particular AI app.

## 8. Checking the quality

Tests can check the text but not the answers. Before a release that changes the
templates or the format, a person tries each template with the fictional data
of §5 in at least two AI apps and checks:

- Are all numbers in the answer also in the text, or clearly marked as
  suggestions?
- Is the current week treated as unfinished?
- Is the answer in the requested language, and does it have the requested
  parts?
- Does the AI say that data is missing instead of inventing it?

Real training data of contributors or users is never used for this. The result
is noted in the pull request, with the names of the apps and the date.

## 9. Later phases

- **Importing a routine [2].** The routine template will also ask for the
  routine as JSON. The format will build on `routines` in
  [export-schema.md §4.5](export-schema.md#45-routines), without IDs. Open is
  how the AI learns the exercise slugs: a list of all exercises would double
  the length of the text.
- **Pasted answers are untrusted.** They are checked with Zod and shown before
  saving, and never lead to an action on their own.
- **MCP server.** Offers the summary object as a tool and the templates as
  prompts.

## 10. Test cases

| # | Situation | Expected |
|---|---|---|
| N1 | Example data of §5 | Exactly the text of §5 |
| N2 | Notes switched off, notes exist | No note anywhere in the text |
| N3 | First workout this week | No averages ("–"), no error |
| N4 | First workout two weeks ago, range 12 weeks | Two weeks in the table, averages over two weeks |
| N5 | No workout in the range | Copy and Share are inactive |
| N6 | Exercise name with `\|` and a line break | Table stays intact |
| N7 | Unit lb | All weights in lb, no "kg" in the text |
| N8 | 35 exercises | 20 listed, "15 more exercises" below |
| N9 | 12 weeks, 20 exercises, 10 routines, 20 long notes | Below 25,000 characters |
| N10 | Preview and clipboard | Identical |

## 11. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| P1 | Format | Markdown with finished numbers, no raw logs except the latest sets (§3, §4) | Proposed |
| P2 | Unit | Display unit. An answer in kg is of little use to someone who trains in lb. ADR 0005 says that exports always use kilograms, but means files read by programs; this text is for reading. To be settled in a follow-up ADR, together with S8 in [screens.md §11](screens.md#11-decisions-and-open-questions). | Proposed, needs an ADR |
| P3 | Korean templates | Already in the MVP instead of Phase 2: three short texts, and the user should understand what they share (§6.5) | Open |
| P4 | Place of the templates | `packages/core/prompts`, so that app and server share them | Proposed |
| P5 | Limits | 20 exercises, 10 routines, 20 notes of 200 characters | Proposed, to be tuned |
| P6 | Goal, available days, injuries | The AI asks (§6.3). Alternative: an optional text field on the screen. | Proposed |
