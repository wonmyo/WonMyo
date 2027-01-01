# Design: Export Schema

- **Status**: Draft
- **Last updated**: 2027-01-01
- **Related**: [FEATURES.md §8](../FEATURES.md#8-data-management--sync),
  [data-model.md](data-model.md),
  [screens.md §6](screens.md#6-settings),
  [ADR 0005](../adr/0005-store-weight-in-kg.md),
  [ADR 0006](../adr/0006-exercise-id-slugs.md)

## 1. Context and scope

A user's training history belongs to the user. This document defines the files
WonMyo writes when the user exports it, and how these formats may change
without making old files unreadable.

### Goals

- **JSON** holds everything that was logged, so that a later version, another
  app or the WonMyo server can read it back.
- **CSV** opens in a spreadsheet and is easy to understand there.
- A file explains itself. Reading it needs neither the app nor its exercise
  library.
- A file written today stays readable by every later version.

### Non-goals

- The import screen and its choices (Phase 2). §7 only makes sure that the
  format allows an import.
- CSV files from other apps (Phase 2).
- The summary for AI apps, which has its own format (see
  [ai-export.md](ai-export.md)).
- Sync, which also needs deletion markers (see `sync-protocol.md`, Phase 3).

> **Note**: The MVP can export but not import. Until Phase 2, a JSON file is a
> copy for safekeeping that the app cannot restore yet. The export screen says
> so.

## 2. What is exported

| Data | JSON | CSV |
|---|---|---|
| Finished workouts with exercises and sets | Yes | Yes |
| Notes | If switched on (§6) | If switched on (§6) |
| Routines | Yes | No |
| Custom exercises and their muscles | Yes | Name only |
| Built-in exercises | Those the file refers to | Name only |
| Rest time and note per exercise | Yes | No |
| A workout in progress, drafts | No | No |
| Deleted data | Only what a workout still refers to (§4.3) | Only what a workout still refers to |
| App settings, permissions | No | No |
| Volume, estimated 1RM, records | No | No |

Derived numbers are left out because they can always be recomputed
([calculations.md](calculations.md)), and a stored copy could contradict the
logs.

An export always contains the whole history. There is no time range.

## 3. JSON format

### 3.1 Example

```json
{
  "format": "wonmyo-export",
  "schema_version": "1.0",
  "exported_at": "2027-01-01T01:15:00.000Z",
  "app_version": "0.1.0",
  "library_version": "1",
  "display_unit": "kg",
  "includes_notes": true,
  "exercises": [
    {
      "id": "barbell-bench-press", "is_custom": false,
      "is_deleted": false, "updated_at": null,
      "name_en": "Barbell Bench Press", "name_ko": "바벨 벤치프레스",
      "equipment": "barbell", "movement_pattern": "push",
      "load_type": "external", "volume_factor": 1,
      "muscles": [
        { "muscle_id": "chest", "role": "primary", "weight": 1 },
        { "muscle_id": "front-delts", "role": "secondary", "weight": 0.5 },
        { "muscle_id": "triceps", "role": "secondary", "weight": 0.5 }
      ]
    },
    {
      "id": "custom:01a19bea-8380-78b4-a652-e44da7f29e26",
      "is_custom": true, "is_deleted": false,
      "updated_at": "2026-11-02T11:00:00.000Z", "name_en": "Ring Push-up",
      "name_ko": null, "equipment": "bodyweight",
      "movement_pattern": "push", "load_type": "bodyweight",
      "volume_factor": 1,
      "muscles": [
        { "muscle_id": "chest", "role": "primary", "weight": 1 }
      ]
    }
  ],
  "exercise_preferences": [
    {
      "exercise_id": "barbell-bench-press", "default_rest_sec": 150,
      "notes": "Feet flat", "updated_at": "2026-11-02T11:00:00.000Z"
    }
  ],
  "routines": [
    {
      "id": "01a19bea-8380-7e27-9365-50a4a3a65c0c", "name": "Push day",
      "notes": null, "is_deleted": false,
      "updated_at": "2026-11-02T11:00:00.000Z",
      "exercises": [
        {
          "id": "01a19bea-8380-732f-8b12-24083fd22f89",
          "exercise_id": "barbell-bench-press", "superset_group": null,
          "rest_sec": null, "notes": null,
          "sets": [
            {
              "id": "01a19bea-8380-71e8-9818-f8c99d5d3195",
              "set_type": "working", "target_weight_kg": 60,
              "target_reps_min": 8, "target_reps_max": 12,
              "target_rpe": null
            }
          ]
        }
      ]
    }
  ],
  "workouts": [
    {
      "id": "01a2bbfc-3dc0-7504-990e-945de2e8e781",
      "started_at": "2026-12-28T18:30:00.000+09:00", "duration_sec": 3480,
      "source": "live",
      "routine_id": "01a19bea-8380-7e27-9365-50a4a3a65c0c", "notes": null,
      "updated_at": "2026-12-28T10:28:00.000Z",
      "exercises": [
        {
          "id": "01a2bbfc-3dc0-7c75-b636-d85099090016",
          "exercise_id": "barbell-bench-press", "superset_group": null,
          "rest_sec": 150, "notes": null,
          "sets": [
            {
              "id": "01a2bbfc-3dc0-7b54-8d6b-8f0be2119c3d",
              "set_type": "warmup", "weight_kg": 40, "reps": 10,
              "rpe": null, "rir": null,
              "completed_at": "2026-12-28T18:31:35.444+09:00",
              "notes": null
            },
            {
              "id": "01a2bbfc-3dc0-7e6e-918d-264aad6c210f",
              "set_type": "working", "weight_kg": 60, "reps": 10,
              "rpe": null, "rir": 2,
              "completed_at": "2026-12-28T18:35:40.092+09:00",
              "notes": "Felt easy, go up"
            }
          ]
        },
        {
          "id": "01a2bbfc-3dc0-7f94-acd3-cf92c190b11f",
          "exercise_id": "custom:01a19bea-8380-78b4-a652-e44da7f29e26",
          "superset_group": null, "rest_sec": 120, "notes": null,
          "sets": [
            {
              "id": "01a2bbfc-3dc0-7930-a639-38b370a19fa0",
              "set_type": "working", "weight_kg": null, "reps": 15,
              "rpe": null, "rir": 1,
              "completed_at": "2026-12-28T18:41:40.970+09:00",
              "notes": null
            }
          ]
        }
      ]
    }
  ]
}
```

### 3.2 General rules

| Topic | Rule |
|---|---|
| Names | `snake_case`, the same as the columns in [data-model.md](data-model.md) |
| Encoding | UTF-8 without byte order mark, indented by 2 spaces |
| Order | The position in an array is the order of exercises, sets and routines. There is no `position` field. Workouts are sorted by `started_at`, oldest first. |
| Missing values | Every field is present. `null` means "not recorded". The only exception is `notes` (§6). |
| Weights | Kilograms, not rounded. A set entered as 225 lb appears as `102.05828325`. |
| Local times | `started_at` and `completed_at` are ISO 8601 with milliseconds and the offset stored with the workout. The first ten characters are the day the user trained. |
| Other times | `exported_at` and `updated_at` are in UTC, ending in `Z` |
| IDs | Unchanged from the database, so that importing a file twice creates no duplicates |

## 4. JSON fields

### 4.1 Header

| Field | Type | Meaning |
|---|---|---|
| `format` | text | Always `wonmyo-export` |
| `schema_version` | text | `major.minor`, see §5 |
| `exported_at` | time | When the file was written |
| `app_version` | text | Version of the app that wrote it |
| `library_version` | text | Version of the built-in exercise library |
| `display_unit` | `kg` or `lb` | The user's setting, for information only |
| `includes_notes` | true or false | Whether notes were exported |

The header names neither the user nor the device.

### 4.2 `workouts`

| Field | Type | Meaning |
|---|---|---|
| `id` | UUID | |
| `started_at` | time | |
| `duration_sec` | number or null | The end is start plus duration and is not exported |
| `source` | `live` or `manual` | |
| `routine_id` | UUID or null | Found in `routines` |
| `notes` | text or null | |
| `updated_at` | time | Newest change to the workout or anything in it, deletions included |
| `exercises` | list | |

Each entry of a workout's `exercises` has `id`, `exercise_id`,
`superset_group`, `rest_sec`, `notes` and `sets`. Entries with the same
`superset_group` form a superset.

| Field of a set | Type | Meaning |
|---|---|---|
| `id` | UUID | |
| `set_type` | `warmup`, `working`, `drop` or `failure` | |
| `weight_kg` | number or null | Depends on `load_type` ([calculations.md §4](calculations.md#4-what-the-entered-weight-means)). Null for bodyweight sets without added weight. |
| `reps` | number | |
| `rpe`, `rir` | number or null | At most one of them has a value |
| `completed_at` | time or null | Null for workouts logged afterwards |
| `notes` | text or null | |

There is no `is_completed`, because only completed sets are exported. The links
from a workout to the single rows of its routine are left out too: they are
needed only until the workout is finished.

### 4.3 `exercises`

Contains every custom exercise, and every built-in exercise that is referred to
anywhere in the file.

| Field | Type | Meaning |
|---|---|---|
| `id` | text | Slug or `custom:<uuid>` |
| `is_custom` | true or false | |
| `is_deleted` | true or false | Deleted, but still used by a workout |
| `name_en`, `name_ko` | text or null | At least one has a value |
| `equipment`, `movement_pattern`, `load_type`, `volume_factor` | | As in [data-model.md §4.1](data-model.md#41-reference-data-bundled-with-the-app) |
| `muscles` | list | `muscle_id`, `role` and `weight`, the share of a set from 0 to 1 |
| `updated_at` | time or null | Null for built-in exercises |

Built-in exercises are included for readers that do not have the library. The
app itself ignores these entries on import and uses its own.

### 4.4 `exercise_preferences`

`exercise_id`, `default_rest_sec`, `notes` and `updated_at`.

### 4.5 `routines`

Each routine has `id`, `name`, `notes`, `is_deleted`, `updated_at` and
`exercises`. Its exercises have the same fields as those of a workout. Their
sets have `id`, `set_type`, `target_weight_kg`, `target_reps_min`,
`target_reps_max` and `target_rpe`.

A deleted routine is exported only if a workout refers to it, with an empty
list of exercises. Without it, the workout would lose its name.

### 4.6 Rules a schema cannot express

- Every `exercise_id` and `routine_id` exists in the file, and every
  `muscle_id` is on the list of
  [exercise-library.md §3](exercise-library.md#3-muscles).
- No `id` appears twice.
- Values are within the limits of
  [workout-session.md §4.2](workout-session.md#42-valid-values).

These checks are part of the Zod schema in `packages/core`, next to the
structure.

## 5. Versions

`schema_version` belongs to the format and is independent of the app version
and of database migrations.

| Change | Version |
|---|---|
| A new optional field or list that old readers can ignore safely | Minor: 1.0 → 1.1 |
| A field removed, renamed or changed in meaning or unit | Major: 1.1 → 2.0 |
| A new value in a fixed list, such as another `set_type` | Major, because old readers do not know how to count it |
| New built-in exercises | None |

A reader compares the version in the file with its own:

| File is | Reader does |
|---|---|
| Same major version, same or older minor | Reads it |
| Same major version, newer minor | Reads it, ignores unknown fields and tells the user that something may be missing |
| Older major version | Converts it step by step. **These converters are never removed.** |
| Newer major version | Refuses and asks to update the app |

### The public schema

`packages/schema` contains one JSON Schema file per major version, for example
`export-v1.schema.json`, generated from the Zod schema. It allows unknown
fields, as the rules above require. CI fails if:

- the generated file differs from the committed one
- an example file from an earlier release no longer passes

## 6. Notes and privacy

Notes can contain personal things, such as injuries. The export screen
therefore has a visible switch, "Include notes". It covers the notes of
workouts, exercises, sets, routines and exercise preferences.

**Proposal: on by default.** An export is the user's own copy, and a copy that
silently lacks data is discovered only when it is too late. "Ask AI" is
different: its text is meant for someone else, so notes stay off there.

If the switch is off, `includes_notes` is `false` and the `notes` fields are
**missing**, not `null`. An import can thus tell "not exported" from "no note"
and does not delete existing notes.

The export screen also says that the file is not encrypted and can be read by
anyone who receives it.

## 7. What an import can rely on

To be designed in Phase 2. The format already supports these rules:

- The whole file is checked first and imported in one transaction, or not at
  all.
- Workouts, routines and custom exercises are matched by `id`. Unknown ones are
  added. For known ones, the newer `updated_at` wins as a whole, including a
  local deletion.
- Nothing is deleted because it is missing in the file.
- A built-in exercise the app does not know yet, from a newer library, is added
  from its entry in the file and replaced by the next library update.

The server could read the same files, which would give it data before sync
exists (open question A5 in
[ARCHITECTURE.md](../ARCHITECTURE.md#9-open-questions)).

## 8. CSV format

One row per set, warm-ups included, sorted by start time, exercise and set.

```csv
workout_id,date,start_time,duration_min,workout_name,workout_notes,exercise_number,exercise_id,exercise_name,load_type,volume_factor,exercise_notes,superset_group,set_number,set_type,weight_kg,reps,rpe,rir,set_notes
01a2bbfc-3dc0-7504-990e-945de2e8e781,2026-12-28,18:30,58,Push day,,1,barbell-bench-press,Barbell Bench Press,external,1,,,1,warmup,40,10,,,
01a2bbfc-3dc0-7504-990e-945de2e8e781,2026-12-28,18:30,58,Push day,,1,barbell-bench-press,Barbell Bench Press,external,1,,,2,working,60,10,,2,"Felt easy, go up"
01a2bbfc-3dc0-7504-990e-945de2e8e781,2026-12-28,18:30,58,Push day,,2,custom:01a19bea-8380-78b4-a652-e44da7f29e26,Ring Push-up,bodyweight,1,,,1,working,,15,,1,
```

| Column | Content |
|---|---|
| `workout_id` | Groups the rows of one workout |
| `date`, `start_time` | Local day and time of the start, `2026-12-28` and `18:30` |
| `duration_min` | Rounded to whole minutes, empty if not recorded |
| `workout_name` | Name of the routine, empty if there was none |
| `exercise_number` | Position in the workout, starting at 1 |
| `exercise_id`, `exercise_name` | The name in the app's language |
| `load_type`, `volume_factor` | Needed to calculate volume correctly |
| `superset_group` | Same value = same superset |
| `set_number` | Position in the exercise, starting at 1, all set types counted |
| `set_type`, `reps`, `rpe`, `rir` | As in JSON |
| `weight_kg` | Rounded to 3 decimals |
| `workout_notes`, `exercise_notes`, `set_notes` | The columns are always there, but empty if notes are switched off |

Details that decide whether a spreadsheet opens it correctly:

- UTF-8 **with** byte order mark. Without it, Excel may show Korean text as
  garbage.
- Comma as separator, `.` as decimal sign, line ends CR LF, quoting as in
  RFC 4180. Line breaks inside notes are kept.
- Column names are English in every language, so that templates work for
  everyone.
- Text that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a
  leading `'`. Otherwise a spreadsheet would read a note such as "- too heavy"
  as a formula.

CSV is for looking at data, not for restoring it. New columns are added only at
the end.

## 9. Writing the file

1. Everything is read in **one** read transaction, so that a set logged at the
   same time cannot lead to half a workout.
2. The result is checked against the Zod schema. A failure is a bug in the app,
   but the user must still get their data: the file is written anyway and the
   screen says that it may have problems.
3. The file is written to the app's cache folder under a temporary name and
   renamed when complete.
4. The share sheet opens. The user decides where the file goes.
5. Files in this folder are deleted at the next launch, not directly after
   sharing, because the receiving app may still be reading.

| Format | File name | Type |
|---|---|---|
| JSON | `wonmyo-export-2027-01-01.json` | `application/json` |
| CSV | `wonmyo-sets-2027-01-01.csv` | `text/csv` |

**Size**: five years with 4 workouts a week and 20 sets each are 20,800 sets,
about 9 MB as JSON and 3 MB as CSV. This fits into memory, so the file does not
have to be written in pieces.

### If the database cannot be opened by the app

When a migration fails at launch, the code that writes the JSON file expects
the **new** tables and cannot read the old ones. In this case the app offers a
copy of the **SQLite file** instead, made with `VACUUM INTO` so that it is
complete and consistent. It contains everything, including notes and deleted
rows, and the screen says so
([data-model.md §8](data-model.md#8-migrations)).

## 10. Test cases

| # | Situation | Expected |
|---|---|---|
| X1 | Example from §3.1 | Passes the public JSON Schema and the Zod schema |
| X2 | Export, import into an empty database, export again | Same file except for `exported_at` (Phase 2) |
| X3 | Workout started at 00:30 in Seoul | Date is the local day, not the day before |
| X4 | Set entered as 225 lb | `102.05828325` in JSON, `102.058` in CSV, and 225 lb again after import |
| X5 | Workout with a deleted custom exercise and a deleted routine | Both are in the file with `is_deleted: true` |
| X6 | Notes switched off | No `notes` field in the JSON, empty columns in the CSV |
| X7 | Note with a comma, quotation marks, a line break and Korean text | Unchanged after reading the CSV |
| X8 | Note "- too heavy" | Opens as text, not as an error |
| X9 | Workout in progress during the export | Not in the file |
| X10 | No data at all | Valid file with empty lists; CSV with the header row only |

X7 and X8 also need a manual check in Excel, Google Sheets and Numbers.

## 11. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| F1 | Structure of the JSON | Nested by workout and self-contained, with the exercises used (§3, §4.3). Alternative: a copy of the tables; simpler to write, but tied to the database and hard to read for others. | Proposed |
| F2 | Notes (screens S6) | Visible switch, on by default (§6) | Proposed |
| F3 | Versions | `major.minor`; old files stay readable for good (§5) | Proposed |
| F4 | CSV | One row per set, for reading only (§8) | Proposed |
| F5 | Failed migration | Copy of the SQLite file instead of JSON (§9) | Proposed |
| F6 | Weight in lb in the CSV | ADR 0005 and ADR 0007 say kilograms only for files. A second column `weight_lb` would be handy for people who use lb. | Open |
| F7 | Address of the public schema (`$id`) | Needs a URL that never changes. A file in the GitHub repository works until the project has its own domain. | Open, before the first release |
| F8 | Encrypted export | A password would protect the file, but a forgotten one makes the copy worthless, and other apps could not read it. | Open |
