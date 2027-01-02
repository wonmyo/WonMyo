# Design: Exercise Library

- **Status**: Draft
- **Last updated**: 2027-01-02
- **Related**: [FEATURES.md §2](../FEATURES.md#2-exercise-library),
  [data-model.md](data-model.md),
  [calculations.md](calculations.md),
  [ADR 0006](../adr/0006-exercise-id-slugs.md)

## 1. Context and scope

Every muscle statistic in WonMyo depends on the exercise library: which muscles
an exercise trains, and what the entered weight means. This document defines
where that data comes from, how it is written and reviewed, and how the app
uses it. The data lives in `packages/exercises`.

### Goals

- A built-in library that is free to use and redistribute under MIT.
- Muscle mappings good enough to base statistics on.
- Korean and English names, findable by the words people actually use.
- Small, reviewable contributions that need no app code.

### Non-goals

- The largest possible library. Custom exercises cover the rest.
- Form guides and videos (Phase 2). Illustrations also come in Phase 2, but
  their rules are set here (§11), so that early contributions follow them.
- Exercises measured in time or distance (see E3).

## 2. Source data

**Decision**: WonMyo maintains its **own curated dataset**. It uses
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (release
v1.1.0) as a starting point for names, equipment and first-draft muscles.

| Source | License | Assessment |
|---|---|---|
| **free-exercise-db** | Unlicense (public domain) for the data | Usable. Needs the corrections below. |
| wrkout/exercises.json | Unlicense | The upstream of free-exercise-db; less actively maintained. |
| wger | Creative Commons, different per entry | Many entries may be share-alike, which complicates an MIT project. Not used. |
| Writing everything ourselves | Ours | Cleanest, but the slowest start. |

### Why not import it as it is

Release v1.1.0 has 887 entries. 484 of them are strength exercises with
equipment WonMyo supports, and these have gaps that matter here:

- **No split of the shoulder.** There is one `shoulders` muscle, but front, side
  and rear delts are trained by different exercises.
- **Missing secondary muscles** in 183 of the 484.
- **Secondary muscles that only stabilise**, such as calves for the squat. At
  0.5 sets each they would distort the weekly totals.
- **Many near-duplicates**, and a few common exercises are missing, such as the
  Bulgarian split squat.

### Its images must not be used

The Unlicense covers the JSON data only. The upstream project states that the
images were collected from the internet and that it does not own their
copyright. They must not enter this repository, not even temporarily, because
Git history keeps them. The same goes for text or images copied from other apps
and websites. WonMyo makes its own illustrations instead (§11).

### Attribution

The Unlicense requires no credit, but we give it in `NOTICE`:

```
Exercise data is based in part on free-exercise-db
(https://github.com/yuhonas/free-exercise-db), released under the Unlicense.
```

## 3. Muscles

A closed list of 19 muscles. It is detailed enough to plan training, and coarse
enough that a contributor can assign muscles without an anatomy book.

| Slug | English | Korean | Region | Side | In the source data |
|---|---|---|---|---|---|
| `chest` | Chest | 가슴 | upper | front | chest |
| `front-delts` | Front delts | 전면 삼각근 | upper | front | shoulders |
| `side-delts` | Side delts | 측면 삼각근 | upper | both | shoulders |
| `rear-delts` | Rear delts | 후면 삼각근 | upper | back | shoulders |
| `lats` | Lats | 광배근 | upper | back | lats |
| `upper-back` | Upper back | 등 상부 | upper | back | middle back |
| `traps` | Traps | 승모근 | upper | back | traps |
| `biceps` | Biceps | 이두근 | upper | front | biceps |
| `triceps` | Triceps | 삼두근 | upper | back | triceps |
| `forearms` | Forearms | 전완근 | upper | both | forearms |
| `abs` | Abs | 복근 | core | front | abdominals |
| `obliques` | Obliques | 복사근 | core | front | abdominals |
| `lower-back` | Lower back | 척추기립근 | core | back | lower back |
| `quads` | Quads | 대퇴사두근 | lower | front | quadriceps |
| `hamstrings` | Hamstrings | 햄스트링 | lower | back | hamstrings |
| `glutes` | Glutes | 둔근 | lower | back | glutes |
| `adductors` | Adductors | 내전근 | lower | front | adductors |
| `abductors` | Abductors | 외전근 | lower | back | abductors |
| `calves` | Calves | 종아리 | lower | both | calves |

- `upper-back` means the rhomboids and middle traps; `traps` means the upper
  traps.
- "Side" says where the muscle appears on the body figure (Phase 2).
- Adding a muscle later is possible. Splitting or removing one changes past
  statistics and needs an ADR.

## 4. Assigning muscles

Mappings are training estimates, not measurements. The rules keep them
consistent between contributors.

1. **Primary** (1.0 sets): the muscles the exercise is normally chosen for.
   Usually one, at most three.
2. **Secondary** (0.5 sets): muscles that clearly help **move** the weight. At
   most four.
3. **Leave out** muscles that only stabilise or hold the grip. The one exception
   is the lower back in squats and hip hinges, where holding the position is a
   large part of the work.
4. Assign the exercise as commonly performed, not a special technique.
5. When in doubt between secondary and nothing, choose nothing. A missing half
   set is a smaller error than an invented one.

Built-in exercises use only the weights 1.0 and 0.5.

## 5. Exercise entries

One JSON file per exercise, so that contributions rarely conflict. Field names
match [data-model.md](data-model.md).

`packages/exercises/data/barbell-bench-press.json`

```json
{
  "id": "barbell-bench-press",
  "name_en": "Barbell Bench Press",
  "name_ko": "바벨 벤치프레스",
  "aliases": ["bench", "flat bench", "벤치", "평벤치"],
  "equipment": "barbell",
  "movement_pattern": "push",
  "load_type": "external",
  "volume_factor": 1,
  "primary_muscles": ["chest"],
  "secondary_muscles": ["front-delts", "triceps"],
  "is_deprecated": false
}
```

The tests validate all files with a Zod schema from `packages/core`. After
adding a file, `pnpm --filter @wonmyo/exercises generate` lists it in the module
that the app loads; a test fails if this was forgotten. The dataset version is
computed from the content, so nobody has to raise a number.

### 5.1 Slugs

- Order: side, equipment, variation, movement. Examples:
  `dumbbell-incline-bench-press`, `one-arm-dumbbell-row`.
- Leave the equipment out only if the name already implies it: `pull-up`,
  `leg-press`.
- American spelling, singular, no brand names.

### 5.2 When is it a separate exercise?

Create a separate entry if the equipment, angle or grip changes the muscles or
the usual weight clearly. Incline and flat bench press are separate. Small
differences, such as a slightly wider grip, belong in the notes.

### 5.3 Equipment

| Value | Includes |
|---|---|
| `barbell` | Straight, EZ and trap bar |
| `dumbbell` | Dumbbells |
| `machine` | Plate-loaded and selectorized machines, Smith machine |
| `cable` | Cable stations, including lat pulldown |
| `bodyweight` | No equipment, or only a bar, bench or added weight |
| `other` | Kettlebell, band and anything else |

### 5.4 Movement pattern

| Value | Compound | Single-joint |
|---|---|---|
| `push` | Presses, dips | Chest fly, triceps extension, front and lateral raise |
| `pull` | Rows, pull-ups, pulldowns | Curl, rear delt fly, shrug |
| `squat` | Squat, leg press, lunge | Leg extension |
| `hinge` | Deadlift, hip thrust | Leg curl, back extension |
| `other` | – | Core, calves, adductors, abductors |

### 5.5 Names

- `name_ko` uses the term common in Korean gyms, usually the transliteration
  (벤치프레스, not 누워서 역기 들기).
- `aliases` holds other words people search for, in both languages.

## 6. Initial library

**190 exercises** for the MVP: the common exercises for every muscle and every
kind of equipment. Their mappings are a first draft that still needs a review by
someone with training knowledge (E6). This sample shows how the rules are applied and serves
as the reference for reviews.

| Slug | Korean | Primary | Secondary | `load_type` | Factor |
|---|---|---|---|---|---|
| `barbell-bench-press` | 바벨 벤치프레스 | chest | front-delts, triceps | external | 1 |
| `dumbbell-bench-press` | 덤벨 벤치프레스 | chest | front-delts, triceps | external | 2 |
| `barbell-overhead-press` | 바벨 오버헤드프레스 | front-delts | side-delts, triceps | external | 1 |
| `dumbbell-lateral-raise` | 덤벨 래터럴 레이즈 | side-delts | – | external | 2 |
| `cable-face-pull` | 케이블 페이스풀 | rear-delts | upper-back | external | 1 |
| `pull-up` | 풀업 | lats | biceps, upper-back | bodyweight | 1 |
| `machine-assisted-pull-up` | 어시스트 풀업 | lats | biceps, upper-back | assisted | 1 |
| `lat-pulldown` | 랫풀다운 | lats | biceps, upper-back | external | 1 |
| `one-arm-dumbbell-row` | 원암 덤벨 로우 | lats, upper-back | biceps, rear-delts | external | 2 |
| `dumbbell-curl` | 덤벨 컬 | biceps | forearms | external | 2 |
| `dip` | 딥스 | chest, triceps | front-delts | bodyweight | 1 |
| `barbell-back-squat` | 바벨 백스쿼트 | quads, glutes | adductors, lower-back | external | 1 |
| `dumbbell-goblet-squat` | 덤벨 고블릿 스쿼트 | quads, glutes | adductors | external | 1 |
| `dumbbell-bulgarian-split-squat` | 덤벨 불가리안 스플릿 스쿼트 | quads, glutes | adductors | external | 4 |
| `barbell-deadlift` | 바벨 데드리프트 | glutes, hamstrings, lower-back | quads | external | 1 |
| `barbell-romanian-deadlift` | 바벨 루마니안 데드리프트 | hamstrings, glutes | lower-back | external | 1 |
| `leg-press` | 레그프레스 | quads, glutes | adductors | external | 1 |
| `machine-calf-raise` | 머신 카프레이즈 | calves | – | external | 1 |

`load_type` and `volume_factor` are explained in
[calculations.md §4](calculations.md#4-what-the-entered-weight-means).

## 7. Updating the library

The app compares the bundled dataset version with the last one it applied. If
they differ, it updates the built-in rows in one transaction at launch. Custom
exercises and user preferences are never touched. The applied version is kept in
SQLite's `user_version`, so it is saved in the same transaction.

| Change after release | Allowed? |
|---|---|
| Add an exercise, alias or corrected name | Yes |
| Correct a muscle mapping | Yes, but it changes past statistics, so it must be listed in the release notes |
| Change `load_type` or `volume_factor` | **No.** They define what users have already entered. Deprecate the entry and add a new one. |
| Rename or remove a slug | **No** (ADR 0006). Set `is_deprecated` instead. |

A deprecated exercise disappears from the library and the exercise picker.
Logs and routines that use it keep working.

## 8. Custom exercises

| Field | Input |
|---|---|
| Name | Required, one name in any language. A duplicate name shows a warning but is allowed. |
| Primary muscles | Required, at least one |
| Equipment | Required |
| Secondary muscles | Optional |
| How the weight is counted | Plain-language choices that set `load_type` and `volume_factor`, for example "Weight of one dumbbell, both arms together". Default: total weight. |
| Movement pattern | Optional, default `other` |

- The name is saved in the column of the current app language, the other stays
  null.
- After the first logged set, `load_type` and `volume_factor` can no longer be
  changed, for the same reason as in §7. Everything else stays editable.
- For deletion see
  [data-model.md §4.1](data-model.md#41-reference-data-bundled-with-the-app).

**Display name**, for every exercise: name in the app language, otherwise the
name in the other language.

## 9. Search and filters

- Search covers both names and all aliases, whatever the app language is.
- Before comparing, both sides are normalised to Unicode NFC and lower case,
  and spaces and hyphens are removed. "벤치 프레스" finds "벤치프레스", and
  "pullup" finds "Pull-Up".
- All typed words must match, in any order.
- Order: exercises with a name or alias starting with the search text, then other
  matches. Within each group, recently used exercises come first, then the
  alphabet of the app language.
- Filters: muscle and equipment. Several values of one filter mean "or"; the
  two filters together mean "and". The muscle filter looks at primary muscles,
  then lists secondary matches below.

With a few hundred rows this runs in memory. No full-text index is needed.

## 10. Automatic checks

CI rejects a change to `packages/exercises` if:

- an entry does not match the schema, or its file name differs from its `id`
- a name is missing in one language or used twice in the same language
- a muscle is not on the list, or is both primary and secondary
- there are no primary muscles, more than three, or more than four secondary
- a released slug is missing, or its `load_type` or `volume_factor` changed

Released slugs are recorded in a file that is updated with each release.
Whether a mapping is **sensible** is decided in review, using §4 and §6.

## 11. Illustrations (Phase 2)

WonMyo draws its own illustrations, with the help of AI image tools. Each
exercise gets two: the **start** and the **end** position.

### 11.1 Allowed input

| Input to the image tool | Allowed? |
|---|---|
| Text written for this project | Yes |
| The WonMyo reference figure (§11.2) | Yes |
| Photos taken by the contributor for this purpose, with the consent of everyone shown | Yes |
| Renders of a 3D figure whose license allows it | Yes |
| Images from free-exercise-db, other apps, websites or books | **No**, neither as a reference nor for tracing |

Photos of people are not committed to the repository. When using an online
tool, choose a plan that does not train on uploaded images.

### 11.2 Consistent look

- One approved reference figure and style, stored in the repository, is given
  to the tool for every illustration.
- The pose comes from a photo or a 3D figure, not from text alone. Text is too
  vague for joint angles, grip and equipment.
- Start and end position use the same camera angle, figure and equipment. The
  angle is the one that shows the movement best, usually from the side.
- Transparent background, no text, no logos or brand names, readable in light
  and dark mode.

### 11.3 Choosing a tool

No tool is prescribed, but its terms must let us publish the results in an MIT
repository **without limits on how others use them**. Terms that forbid certain
uses of the output for everyone, such as AI training, rule a tool out. Check
them again before each larger batch, because they change.

Candidates as of January 2027: Nano Banana 3 (Google) and GPT-Image-2.6
(OpenAI) as online services, Qwen-Image-Edit-2511 and FLUX.2 klein 4B (both
Apache 2.0) for running locally. The choice is made by drawing the same five
exercises with each candidate: bench press, squat, deadlift, pull-up and
lateral raise.

### 11.4 Review

A wrong illustration can teach a harmful movement. Someone with training
knowledge, other than the person who made it, checks every one:

- joint angles, back position and foot placement
- grip, hand position and number of fingers
- equipment: complete, correctly held, physically possible
- start and end belong to the same movement
- the picture matches the exercise's name and equipment

An illustration that fails is left out. The app works without one.

### 11.5 Files and records

```
packages/exercises/images/barbell-bench-press/
  start.webp
  end.webp
  source.json
```

`source.json` records how the images were made:

```json
{
  "tool": "name and version of the model",
  "created_at": "2027-01-01",
  "pose_reference": "own photo",
  "edited_by_hand": true,
  "reviewed_by": "github-handle"
}
```

- CI rejects images without a complete `source.json`, or for an unknown slug.
- `NOTICE` states that the illustrations were made with AI tools. Purely
  AI-generated images may not be protected by copyright in some countries, so
  the project should not rely on owning them.

## 12. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| E1 | Source | Own curated dataset, started from free-exercise-db data, without its images (§2) | Proposed |
| E2 | Muscle list | 19 muscles with the shoulder split in three (§3). The neck is left out. | Proposed |
| E3 | Timed exercises such as the plank | Not in the MVP: a set needs reps. Would need a `duration_sec` column on `sets`. | Open |
| E4 | Changing a built-in mapping | Not possible for users. Could be a per-user override or "copy as custom exercise". | Open |
| E5 | Search by Korean initial consonants (ㅂㅊ → 벤치) | Useful and common in Korean apps, but not needed for the MVP | Open |
| E6 | Who reviews mappings and illustrations | At least one person with training knowledge besides the author, once the project has several maintainers | Open |
| E7 | Illustrations | Made by the project with AI tools, from own pose references, with a human check (§11) | Proposed |
| E8 | Existing open illustrations | [free-exercise-animations](https://github.com/RobinJue/free-exercise-animations) (CC BY 4.0, 147 exercises in January 2027) could replace part of the work. It requires credit, has its own look, and its movements would need the same review. | Open |
