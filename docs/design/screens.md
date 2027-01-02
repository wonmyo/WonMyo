# Design: Screens and Navigation

- **Status**: Draft
- **Last updated**: 2027-01-02
- **Related**: [FEATURES.md](../FEATURES.md),
  [ARCHITECTURE.md](../ARCHITECTURE.md),
  [workout-session.md](workout-session.md),
  [calculations.md](calculations.md),
  [exercise-library.md](exercise-library.md)

## 1. Context and scope

This document defines which screens the MVP has, how the user moves between
them, and what each one shows. Behaviour and formulas are defined in the
documents above and only linked here.

### Goals

- Every **[M]** feature has a place in the app (checked in §9).
- The most frequent action, completing a set, works with one thumb.
- From any screen, a workout in progress is one tap away.
- Phase 2 screens can be added without moving what users already know.

### Non-goals

- Visual design: colours, type, icons, app name and logo (see S9).
- Final wording. Texts here are examples; the real ones live in the Korean and
  English resource files.
- Layouts made for tablets.

The wireframes show content and order, not proportions.

## 2. Navigation

Four tabs, with everything else on top of them.

| Tab | Answers | Main content |
|---|---|---|
| **Workout** | What do I do now? | Start a workout, routines |
| **History** | What have I done? | Calendar, past workouts, Ask AI |
| **Exercises** | How am I doing on this exercise? | Library, charts |
| **Settings** | – | Preferences, export, about |

```mermaid
flowchart TD
    first["Welcome<br/>first launch only"] --> home

    subgraph tabs["Tabs"]
        home["Workout"]
        history["History"]
        exercises["Exercises"]
        settings["Settings"]
    end

    home -->|"start"| live["Live workout"]
    home --> routine["Routine"]
    routine -->|"start"| live
    routine --> routineEdit["Routine editor"]
    live -->|"finish"| summary["Summary"]
    summary --> home

    history --> session["Workout detail"]
    history --> askai["Ask AI"]
    history -->|"log past workout"| editor["Workout editor"]
    home -->|"log past workout"| editor
    session -->|"edit"| editor

    exercises --> exercise["Exercise detail"]
    exercises --> custom["Custom exercise editor"]
    exercise --> custom

    settings --> export["Export"]
    settings --> about["About"]
```

The live workout, the workout editor and the routine editor also open the
**exercise picker** and the exercise detail. These arrows are left out above.

### Routes

File paths for Expo Router in `apps/mobile/src/app`.

| Route | Screen | Shown as |
|---|---|---|
| `welcome` | Welcome | Full screen |
| `(tabs)/index`, `history`, `exercises`, `settings` | The four tabs | Tab |
| `workout` | Live workout | Full screen over the tabs, can be minimised |
| `workout-summary/[id]` | Summary | Full screen |
| `session/[id]` | Workout detail | Push |
| `session-editor` | Workout editor | Full screen |
| `routine/[id]` | Routine | Push |
| `routine-editor` | Routine editor | Full screen |
| `exercise/[id]` | Exercise detail | Push |
| `exercise-editor` | Custom exercise editor | Full screen |
| `exercise-picker` | Exercise picker | Full screen |
| `ask-ai` | Ask AI | Push |
| `export`, `about` | Export, About | Push |

### Rules

- **Minimising.** A live workout can be minimised. A bar above the tabs then
  shows its name, the elapsed time and the running rest. Tapping the bar
  returns to the workout.
- **Going back never loses data.** The Android back gesture on a live workout
  minimises it. In an editor with changes, it asks "Keep editing" or "Discard".
  Without changes, it closes.
- **Rest notification.** Tapping it opens the live workout from anywhere, also
  over an open editor, whose draft is kept. If the workout is already finished,
  the Workout tab opens.
- **Launch.** The app opens on the Workout tab, unless a workout is in progress
  ([workout-session.md §6](workout-session.md#6-recovery)).
- **Destructive actions** ask first if they cannot be undone in place. The
  button names the action ("Delete workout"), never just "OK".

## 3. Workout

### 3.1 Welcome

One screen, shown once. It contains language and weight unit, preset from the
phone's settings, the note that the app gives no medical advice, and a button
"Get started". No account, no tour, no permission requests.

### 3.2 Workout tab

```
+----------------------------------------+
| Workout                                |
|                                        |
| [       Start empty workout          ] |
|                                        |
| Routines                         + New |
| +------------------------------------+ |
| | Push day                   [Start] | |
| | Bench press, Overhead press, +3    | |
| +------------------------------------+ |
| | Pull day                   [Start] | |
| | Deadlift, Lat pulldown, +2         | |
| +------------------------------------+ |
|                                        |
| Log a past workout                   > |
|                                        |
+----------------------------------------+
| Workout  History  Exercises  Settings  |
+----------------------------------------+
```

- **Start** on a card begins the workout at once. Tapping the rest of the card
  opens the routine.
- Routines keep the order the user gave them; they can be reordered here.
- If an unfinished draft exists, a card "Continue your entry for 28 Dec"
  appears at the top.
- If a workout is already in progress, every start button asks first: "Resume"
  or "Finish it first".

### 3.3 Live workout

```
+----------------------------------------+
| v   Push day      32:14       [Finish] |
+----------------------------------------+
| Barbell Bench Press                ... |
|                                        |
|  W   40 kg x 10                   done |
|  1   60 kg x 10   RIR 2           done |
| +------------------------------------+ |
| | Set 2              Target 8-12     | |
| | Last time: 60 kg x 9, RIR 1        | |
| |                                    | |
| |   [ - ]      60 kg        [ + ]    | |
| |   [ - ]      10 reps      [ + ]    | |
| |   RIR        -                     | |
| |                                    | |
| | [          Complete set          ] | |
| +------------------------------------+ |
|  3   60 kg x 10                   open |
|  + Add set                             |
|                                        |
| Barbell Overhead Press             ... |
|  1   40 kg x 8                    open |
|  2   40 kg x 8                    open |
|                                        |
| + Add exercise                         |
+----------------------------------------+
| Rest 1:24      [-15]  [+15]     [Skip] |
+----------------------------------------+
```

**The current set is open, all others are one line each.** This leaves room for
large buttons without hiding the rest of the workout. Weight and reps are
already filled in, so a set done as planned takes one tap on "Complete set".

Which set is the current one:

1. After a set is completed, the superset rule applies if the exercise is in a
   superset ([workout-session.md §4.3](workout-session.md#43-supersets)).
2. Otherwise it is the next open set of the same exercise, then the first open
   set of the exercises below, then any open set above.
3. Tapping any line makes that set current. For a completed set, the button
   reads "Undo complete", and changes to its values are saved directly.

The list scrolls to the current set, but not while the user is typing or
scrolling.

| Element | Details |
|---|---|
| **Weight, reps** | `-` and `+` step; holding repeats. Tapping the number opens the number keypad. It has "Next" for the weight and "Done" for the reps. |
| **RPE or RIR** | One row of values to tap. Tapping the selected one clears it. |
| **Set number** | Opens the set menu: type (warm-up, working, failure), add drop, note, delete. |
| **Target** | The routine's rep range and RPE. Left out without a routine. |
| **Last time** | The matching set of the previous workout; "First time" if there is none. |
| **`...` of an exercise** | Note, rest time, superset, move, delete, open exercise detail. |
| **`...` of a superset** | Also "Remove from superset". Members share a bar on the left and the label "Superset A". |
| **Weight label** | Says what to enter when it is not the total: "kg per dumbbell", "kg added", "kg help" ([calculations.md §4](calculations.md#4-what-the-entered-weight-means)). |
| **Rest bar** | Only while resting. After the end it counts upwards, in inverted colours. Also shown in the exercise picker. |
| **Notices** | A line under the header if rest alerts are not allowed, with a button that opens the setting. |

- Values of an open set are saved as they change, so a restart also brings back
  what was not completed yet. An invalid value is marked and not saved.
- "Discard workout" and the workout note are in a menu next to "Finish".
- Without any completed set, "Finish" offers only to discard or go on.

### 3.4 Summary

Duration, sets and volume ([calculations.md §5.1](calculations.md#51-set-volume)),
then the list of exercises. If the workout differs from its routine, the
changes and the buttons "Update routine" and "Keep as it is" come first
([workout-session.md §7](workout-session.md#7-finishing)). "Done" leads to the
Workout tab.

### 3.5 Routine and routine editor

**Routine** lists the exercises with their sets and targets, and has "Start",
"Edit" and, in a menu, "Delete".

**Routine editor** uses the same exercise and set lines as the live workout,
with targets instead of results:

- Name (required), note, and at least one exercise
- Per exercise: rest time (empty means the default), superset, note, order
- Per set: type, target weight, rep range and target RPE, all optional except
  the type. An empty weight is shown as "as last time".
- One rep field is enough for a fixed number. Filling in the second makes it a
  range, and the lower number must come first.
- Users who chose RIR enter and see the target as RIR. It is stored as
  `target_rpe`, using `RPE = 10 − RIR`.

Nothing is saved until "Save". Unlike a workout, an unsaved routine is lost if
the app is killed.

## 4. History

### 4.1 History tab

```
+----------------------------------------+
| History                       [Ask AI] |
|                                        |
|  <          December 2026           >  |
|  Mo   Tu   We   Th   Fr   Sa   Su      |
|        1    2    3    4    5    6      |
|        *         *         *           |
|  7    8    9   10   11   12   13       |
|  *         *         *                 |
|  ...                                   |
|                                        |
| December: 11 workouts                  |
| +------------------------------------+ |
| | Mon 28   Push day                  | |
| | 58 min, 18 sets, 7,240 kg          | |
| +------------------------------------+ |
| | Sat 26   Workout                   | |
| | -, 12 sets, 3,100 kg               | |
| +------------------------------------+ |
|                                 [ + ]  |
+----------------------------------------+
| Workout  History  Exercises  Settings  |
+----------------------------------------+
```

- The list shows the workouts of the month, newest first. Tapping a day limits
  it to that day; tapping the day again shows the month.
- A selected day also offers "Log a workout on this day". `+` does the same for
  today. Days in the future cannot be selected.
- The day of a workout is the local day it started
  ([calculations.md §3](calculations.md#days-and-weeks)). Weeks start on Monday.
- A workout carries the name of its routine, or "Workout".
- A workout in progress is not listed. It is in the bar above the tabs.

### 4.2 Workout detail

Date, start time, duration, sets, volume and notes, then each exercise with its
sets. Warm-ups are marked. Tapping an exercise opens its detail. A menu has
"Edit" and "Delete workout"; deleting asks first.

### 4.3 Workout editor

Used for past workouts and for editing saved ones
([workout-session.md §8](workout-session.md#8-past-and-edited-workouts)).

```
+----------------------------------------+
| X   Past workout                [Save] |
+----------------------------------------+
| Date          Mon 28 Dec 2026          |
| Start         18:30                    |
| Duration      not recorded             |
| From routine  none                     |
|                                        |
| Barbell Bench Press                ... |
|  1    [  60 ] kg  x  [ 10 ]   RIR [  ] |
|  2    [  60 ] kg  x  [  9 ]   RIR [  ] |
|  + Add set                             |
|                                        |
| + Add exercise                         |
+----------------------------------------+
```

- All sets are editable lines, because someone entering a finished workout goes
  through them in one go. There is no "Complete" and no rest timer.
- Every set in the list is saved as done, including those filled in from a
  routine. A line above the sets says so: "Remove sets you did not do".
- Choosing a routine is possible for a new entry only, and only while it has no
  exercises.
- "Save" is always active. If something is missing, it scrolls to the first
  problem and names it.
- If a draft already exists, starting another one asks: "Continue" or "Discard
  the old one".

### 4.4 Ask AI

One screen, top to bottom:

1. **Time range**: last 4, 8 or 12 complete weeks, plus the current one.
   Default: 4.
2. **Question**: weekly review, routine recommendation or plateau analysis.
   Default: weekly review.
3. **Include workout notes**: off unless enabled before.
4. **Preview**: the exact text that will be handed over.
5. **Copy** and **Share**.

Before the first use, a notice explains that the text leaves the app and is
then subject to the rules of the chosen AI app. It has to be accepted once. If
the time range has no workouts, both buttons are inactive and the screen says
why. The content of the text and the notice are defined in
[ai-export.md](ai-export.md).

## 5. Exercises

### 5.1 Exercises tab

A search field, filters for muscle and equipment, and the list. Each row shows
the name, the primary muscles and the date it was last done. Search and order
follow [exercise-library.md §9](exercise-library.md#9-search-and-filters). `+`
creates a custom exercise. Without a match, the screen offers to create one
with the searched name.

### 5.2 Exercise picker

The same list with check boxes. Several exercises can be chosen at once and are
added in the order they were tapped. The button shows the number: "Add 3".

In a live workout, an exercise added by hand starts with one open working set,
filled in as described in
[workout-session.md §3](workout-session.md#suggested-values).

### 5.3 Exercise detail

```
+----------------------------------------+
| <   Barbell Bench Press            ... |
|     Chest  |  Front delts, Triceps     |
|                                        |
| [Est. 1RM]  [Top weight]  [Volume]     |
|                                        |
|  80 |                         *        |
|     |              *    *              |
|  74 |    *    *                        |
|     +------------------------------    |
|       Oct       Nov       Dec          |
|       [3 months]   [1 year]   [All]    |
|                                        |
| Rest time            2:00            > |
| Note                 Seat height 4   > |
|                                        |
| Recent workouts                        |
|  28 Dec    60x10  60x10  60x9          |
|  24 Dec    60x8   60x8   60x8          |
+----------------------------------------+
```

Which charts exist depends on the `load_type`:

| `load_type` | Charts |
|---|---|
| `external` | Estimated 1RM, top weight, session volume |
| `bodyweight` | Most reps without added weight, added weight |
| `assisted` | Help, with the note "less is better" |

- One point per session. Sessions without a value are left out, not drawn as 0.
- Tapping a point shows the value and date, and opens the workout from there.
- With fewer than two points, the screen shows the value instead of a chart.
- Each chart has a text summary for screen readers, such as "Estimated 1RM, 3
  months: from 74 to 80 kg".
- Rest time and note are the user's own (`exercise_preferences`) and exist for
  built-in exercises too. The note is also shown in the live workout.
- For custom exercises, the menu has "Edit" and "Delete". Deleting names the
  routines that use it
  ([workout-session.md §9](workout-session.md#9-deleted-exercises)).

### 5.4 Custom exercise editor

The fields of
[exercise-library.md §8](exercise-library.md#8-custom-exercises), in that order.
How the weight is counted is chosen by example, never by the terms `load_type`
or `volume_factor`. Once sets exist, this field is locked and says why.

## 6. Settings

| Group | Setting | Default |
|---|---|---|
| **Training** | Weight unit: kg or lb | From the phone's region |
| | Weight step | 2.5 kg or 5 lb |
| | Effort: RPE or RIR | RIR |
| | Rest time | 2:00 |
| | Rest alerts: state of the permissions, with a link to the system setting | – |
| **Display** | Theme: system, light or dark | System |
| | Language: system, Korean or English | System |
| **Data** | Export | – |
| | Ask AI: include workout notes | Off |
| **About** | Version, source code, licenses and credits, medical note, privacy | – |

- Changes apply at once, without a save button or restart.
- Changing the unit changes the display only; stored values stay in kg.

**Export** offers the format (JSON or CSV), says what the file contains, and
opens the share sheet. Whether notes are included is a visible choice on this
screen. The screen also says that the file is not encrypted and cannot be
imported yet ([export-schema.md](export-schema.md)).

## 7. Empty, loading and error states

| Situation | What the user sees |
|---|---|
| No routines | One sentence on what a routine is, and "Create routine" |
| No workouts in the month | "No workouts in December", calendar still usable |
| Exercise never done | Muscles and settings, "No workouts yet" instead of the chart |
| Loading | Nothing for short waits; a placeholder in the shape of the content if it takes longer than 300 ms |
| A set could not be saved | Message at the set with "Try again". The set stays open. |
| Export failed | The reason and "Try again". No half-written file is shared. |
| The database could not be updated at launch | A separate screen with the reason, "Try again" and "Save a copy of my data" ([data-model.md §8](data-model.md#8-migrations)). No other screen opens. |

There is no offline state, because nothing in the MVP needs a network.

## 8. Rules for all screens

**Touch and reach**

- Touch targets are at least 48 × 48 dp, in the live workout's current set at
  least 56 dp high.
- Swipes and long presses are only shortcuts. Everything they do is also in a
  menu.

**Accessibility**

- Text follows the system size. At 200%, lines wrap and nothing is cut off; in
  the current set, the steppers move below the value.
- Contrast is at least 4.5 : 1 for text, in light and dark mode.
- Colour never carries meaning alone: completed sets also have a check mark,
  warm-ups a "W".
- A set is read as one sentence: "Set 2, working set, 60 kilograms, 10 reps,
  completed".
- The timer is announced when it starts and ends, not every second.

**Numbers**

| Value | Shown as |
|---|---|
| Entered weight | As entered, up to 2 decimals, without trailing zeros: 60, 62.5, 61.25 ([ADR 0007](../adr/0007-weight-display.md)) |
| Estimated 1RM | Rounded to 0.5 kg or 1 lb |
| Volume | Whole number with separators: 7,240 kg |
| Duration | 58 min, 1 h 12 min; running: 32:14 |
| No value | "–", never 0 |

**Language**

- No fixed widths for text: Korean and English differ in length.
- Dates and numbers follow the app language.

**Screen sizes**

- Designed for phones in portrait, from 360 dp wide.
- Foldables, tablets and split screen get the same layout with a limited width,
  centred. Nothing may break there, because the system can ignore an
  orientation lock on large screens.

## 9. Where each MVP feature lives

| Feature in `FEATURES.md` | Screen |
|---|---|
| Start and end, set input, set types, quick entry, previous record | Live workout (§3.3) |
| Supersets | Live workout, workout editor, routine editor |
| Rest timer, screen stays on | Live workout |
| Default rest time per exercise | Exercise detail (§5.3) |
| Notes per set and exercise | Live workout, workout editor |
| Log a past workout | Workout tab, History tab, workout editor (§4.3) |
| Edit or delete a workout | Workout detail (§4.2), workout editor |
| Exercise database, search, filters | Exercises tab (§5.1), picker |
| Custom exercises | Custom exercise editor (§5.4) |
| Routine templates, start from a routine | Workout tab (§3.2), routine editor (§3.5) |
| Apply changes to the routine | Summary (§3.4) |
| Charts per exercise | Exercise detail (§5.3) |
| Calendar | History tab (§4.1) |
| Ask AI, its notice and notes setting | Ask AI (§4.4), Settings |
| JSON and CSV export | Settings, Export (§6) |
| kg or lb, dark mode, language | Settings (§6) |
| Medical disclaimer | Welcome (§3.1), About |

### Later phases

| Feature | Place |
|---|---|
| Muscle volume, body heatmap, reports, streaks **[2]** | New tab **Stats** between History and Exercises. "Ask AI" stays in History and is also linked there. |
| PRs **[2]** | Exercise detail, summary |
| Exercise guides and illustrations **[2]** | Exercise detail |
| Programs, today's routine **[2]** | Top of the Workout tab |
| Plate calculator, warm-up sets **[2]** | Live workout: next to the weight, exercise menu |
| Body measurements **[2]** | Stats |
| Import of files and AI answers **[2]** | Settings, Ask AI |
| Server sync, opt-in analytics **[3]** | Settings |

Five tabs are the limit. Anything else goes into an existing tab.

## 10. Main journeys

These become the end-to-end tests. Taps are counted from the Workout tab with
the app open, without dialogs that appear only once.

| # | Journey | Taps |
|---|---|---|
| J1 | Start a routine | 1 |
| J2 | Complete a set as planned | 1 |
| J3 | Complete a set with one more rep than suggested | 2 |
| J4 | Return to a minimised workout | 1 |
| J5 | Open the chart of an exercise visible in the list | 2 |
| J6 | Hand the standard weekly review to the clipboard | 3: History, Ask AI, Copy |
| J7 | Start an empty workout and add one visible exercise | 4: Start, Add exercise, exercise, Add |
| J8 | Finish a workout with no open sets and no routine changes | 2: Finish, Done |

J2, J3 and J8 start in the live workout. A change that adds a tap to one of
these journeys needs a reason in the pull request.

## 11. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| S1 | Tabs | Workout, History, Exercises, Settings; Stats joins in Phase 2 (§2, §9) | Proposed |
| S2 | Set entry | Current set open with large steppers, others one line (§3.3). Alternative: a table with all fields, as in many apps; denser, but with small targets. To be tried with a prototype in a gym. | Proposed |
| S3 | Live workout | Full screen over the tabs, can be minimised (§2) | Proposed |
| S4 | Place of "Ask AI" | In History, because it works on past workouts (§4.4) | Proposed |
| S5 | First launch | One screen, no tour (§3.1) | Proposed |
| S6 | Notes in the JSON and CSV export | Visible switch, on by default ([export-schema.md §6](export-schema.md#6-notes-and-privacy)) | Proposed |
| S7 | Analytics and crash reports | Not in the MVP. They need a service that receives them, while the project runs no backend. Until then, the crash statistics of the app stores, from users who allow them in their phone settings, and GitHub issues have to do. | Accepted |
| S8 | Rounding of entered weights | Shown as entered ([ADR 0007](../adr/0007-weight-display.md)) | Accepted |
| S9 | Visual design | Colours, type, icons and logo; needed before the first release, not before the first screen | Open |
| S10 | Routine from a past workout | "Save as routine" in the workout detail. Not in `FEATURES.md`, but a natural way to get a first routine. | Open |
