# Design: Workout Session

- **Status**: Draft
- **Last updated**: 2027-01-02
- **Related**: [FEATURES.md §1](../FEATURES.md#1-workout-logging),
  [ARCHITECTURE.md](../ARCHITECTURE.md),
  [data-model.md](data-model.md),
  [calculations.md](calculations.md)

## 1. Context and scope

Logging a workout is what WonMyo is used for most, often with one hand, between
heavy sets. This document defines how a workout behaves from start to finish:
its states, set entry, the rest timer, recovery, and changes to the routine.

### Goals

- A completed set is never lost, whatever happens to the app or the phone.
- Completing a set as planned takes one tap.
- The rest alert arrives on time with the screen locked.
- Live, past and edited workouts follow the same rules for sets.

### Non-goals

- Screen layout (see [screens.md](screens.md)).
- Formulas (see [calculations.md](calculations.md)).
- Pausing a workout. The duration is simply end minus start.
- Lock-screen widgets, Live Activities and watch apps (Phase 3 and later).

## 2. States

```mermaid
stateDiagram-v2
    [*] --> InProgress: start empty or from a routine
    InProgress --> InProgress: log, edit, app restart
    InProgress --> Finished: finish
    InProgress --> Deleted: discard
    [*] --> Draft: log a past workout
    Finished --> Draft: edit
    Draft --> Finished: save
    Draft --> [*]: cancel
    Finished --> Deleted: delete
    Deleted --> [*]
```

| State | How it is stored | Counts in statistics? |
|---|---|---|
| **In progress** | `source = 'live'`, `ended_at` null | No |
| **Finished** | Every other session that is not deleted | Yes |
| **Draft** | In `session_drafts` (§8), separate from the real tables | No. While editing, the saved version still counts. |
| **Deleted** | `deleted_at` set | No |

There is at most one workout in progress. Starting another one offers to resume
or finish the current one first.

## 3. Starting

**Empty**: creates a session with the current time and no exercises.

**From a routine**: copies the routine into the new session in one transaction.

- Each exercise gets its position, superset group and rest time, each set its
  type. All sets start as **open** (`is_completed = 0`).
- Copied rows remember their origin in `routine_exercise_id` and
  `routine_set_id`, which is needed in §7.

**Exercise added by hand**: added at the end with one open working set.

### Suggested values

Open sets are filled in so that a set done as planned needs no typing.

| Field | First choice | Otherwise |
|---|---|---|
| Weight | The routine's target weight | Weight of the matching set last time |
| Reps | The routine's target, if it is a single number | Reps of the matching set last time, else the lower end of the target range |
| RPE, RIR, notes | Never filled in | – |

The target range, such as 8–12, is shown next to the field.

**Last time** is the most recent finished session that started **before this
one** and contains a counted set of the exercise. This also holds for past
workouts: logging last Monday's session compares with the one before it, not
with yesterday's. Sets are matched by type and order: the second working set
with the second working set.

## 4. Logging sets

### 4.1 Actions

| Action | Effect |
|---|---|
| **Complete** | Checks the values, sets `is_completed = 1` and `completed_at = now`, starts the rest timer (§5) |
| **Undo complete** | Back to open, clears `completed_at`, stops the timer if this set started it |
| **Add set** | Copies weight, reps and type of the last set. After a drop, it copies the last set that is not a drop. |
| **Add drop** | Adds a `drop` set after the current one and stops a running rest timer |
| **Edit a completed set** | Changes the values only; `completed_at` and the timer stay |
| **Delete set or exercise** | Soft-deletes it and offers to undo for a few seconds |
| **Reorder exercises** | Rewrites `position` in one transaction |

Every action is one transaction and is saved at once. If saving fails, the set
stays open, no timer starts, and an error is shown. Completing the same set
twice, for example by a double tap, has no further effect.

### 4.2 Valid values

| Field | Rule |
|---|---|
| Weight, `external` and `assisted` | Required, 0 to 1000 kg |
| Weight, `bodyweight` | Optional, 0 to 1000 kg |
| Reps | Required, whole number from 1 to 999. A failed attempt with 0 reps is not a completed set. |
| RPE | Optional, 1 to 10 in steps of 0.5 |
| RIR | Optional, whole number from 0 to 10 |

- The user chooses RPE or RIR in the settings and sees only that field.
- Steppers change reps by 1 and the weight by 2.5 kg or 5 lb, which can be
  changed in the settings.
- Both `.` and `,` are accepted as the decimal separator.

### 4.3 Supersets

Exercises with the same `superset_group` are done in turns. A **round** is the
n-th set, not counting drops, of each exercise in the group.

- After completing a set, the app moves on to the next exercise that still has
  an open set in the same round.
- The rest timer starts only when the round is complete.
- Exercises may have different numbers of sets. Those without a set in a round
  are skipped.
- A group with only one exercise left is dissolved.

## 5. Rest timer

### 5.1 When it starts

Completing a set starts the timer, except when:

- the next open set of the exercise is a drop, or
- the superset round is not complete yet.

There is one timer. Completing another set replaces it, or ends it if no rest
follows that set.

### 5.2 How long it runs

The rest time is fixed when an exercise is added to the workout, and saved in
`session_exercises.rest_sec`. The first value that exists is used:

1. the routine's rest time for this exercise
2. the user's default for the exercise (`exercise_preferences`)
3. the general default from the settings, initially 120 seconds

In a superset, the rest time of the exercise completed last applies. A value of
0 turns the timer off; the longest rest is 30 minutes. Changing the rest time during a workout affects this
workout only, with the option to make it the exercise's default.

### 5.3 How it works

The timer is a stored **end time**, not a running counter:

```
ends_at = completed_at + rest_sec ± adjustments
```

- The active timer (`set_id`, `started_at` and `ends_at`) is kept in MMKV, so
  it survives a restart. It belongs to this device and is neither synced nor
  exported.
- The alert always has the same ID, so a new one takes the place of the one
  before. It follows the timer and the next set: when either changes, it is
  scheduled again.
- The user can add or remove 15 seconds, or skip the rest. Adding time to a rest
  that is over starts it again from now.
- After the end, the screen counts upwards, so the real rest stays visible. A
  rest that ended while the app was closed is not shown any more.
- The remaining time never exceeds the full rest time, in case the phone's
  clock is set back.

### 5.4 The alert

| App state | At the end of the rest |
|---|---|
| Workout open on screen | Vibration and a visual change, no system notification |
| Other screen of the app | The bar with the running rest says "Rest over", and vibration |
| Background, locked or closed | Notification with sound and vibration, naming the next set |

The notification is scheduled when the timer starts, because JavaScript does
not run reliably in the background. Tapping it opens the workout. It disappears
when the app is opened.

### 5.5 Permissions

Permission is requested when the first rest timer starts, after a short
explanation, not when the app is first opened. The app explains and asks only
once. Without the permission, the timer works only inside the app, and the
workout screen says so and offers to turn it on.

| Platform | What is needed |
|---|---|
| **iOS** | Notification permission. The alert is marked *time sensitive*, so that it also appears during a Focus; this needs an entitlement in the app. |
| **Android 13 and later** | Notification permission |
| **Android 12 and later** | Also the "Alarms & reminders" permission (`SCHEDULE_EXACT_ALARM`). Android 14 and later deny it to newly installed apps by default. |

Without the Android alarm permission, the system may deliver the alert much too
late for a rest timer. The workout screen therefore says so and opens the system
setting, and the app checks it again whenever it is opened. `USE_EXACT_ALARM` would be granted
automatically, but Google Play restricts who may use it, so we do not rely on
it.

Some manufacturers delay alerts even with the permission. Expo offers a
stricter `alarmClock` mode against that, at the cost of an alarm icon in the
status bar. We start without it and decide after tests on real devices (W6).

### 5.6 Screen

The screen stays on while the workout screen is visible, and only then.

## 6. Recovery

All completed sets are already in the database, so recovery means finding the
way back to the right place.

On launch, and when the app returns to the foreground:

1. Is a workout in progress? If not, nothing happens.
2. Was the last activity less than 4 hours ago? Then the workout opens as it
   was, and the timer continues if `ends_at` has not passed. An app that was
   only in the background stays on the screen where the user left it.
3. Otherwise the user probably forgot to finish. The app asks:
   - **Finish**: ends the workout at the time of the last completed set
   - **Continue**: keeps it running and counts as activity, until the app is
     closed
   - **Discard**: deletes it, after confirmation

"Last activity" is the latest `completed_at`, or `started_at` if no set is
completed. In that case "Finish" is not offered.

The app never ends or deletes a workout on its own.

## 7. Finishing

1. If sets are still open, the app says how many and that they will be removed.
2. In one transaction: open sets and exercises without a completed set are
   soft-deleted, and `ended_at` and `duration_sec` are set.
3. The timer and its alert are cancelled.
4. A summary is shown: duration, sets, volume.
5. If the workout came from a routine and differs from it, the app asks whether
   to update the routine.

A workout without any completed set cannot be finished, only discarded. The
workout is saved before the question in step 5, so closing the app there loses
nothing but the question.

### Updating the routine

The user sees the changes in words, for example "Squat: 1 set added. Curl:
removed.", and chooses **Update routine** or **Keep as it is**.

| Part of the routine | After an update |
|---|---|
| Exercises, order, supersets, rest times | As in the workout |
| Number and types of sets | As in the workout |
| Target weight | The weight used. If the routine had none, it stays empty, which means "as last time". |
| Target reps and RPE | **Kept** for sets that came from the routine, so a range such as 8–12 is not replaced by "10" |
| Targets of added sets | Copied from the set before; for a new exercise, the reps done |

Rows are matched by `routine_exercise_id` and `routine_set_id` and updated in
place. New rows are added and missing ones soft-deleted, all in one
transaction. If the routine was deleted in the meantime, the question is
skipped.

## 8. Past and edited workouts

Logging a past workout and editing a saved one use the same editor. Both work
on a **draft**, so that a half-finished entry never appears in statistics and
"Cancel" is always possible.

- The draft is stored after every change in `session_drafts`, a local table
  that is neither synced nor exported. It survives a restart, and the app
  offers to continue it.
- **Save** writes all changes in one transaction and removes the draft.
- There is one draft at a time. It can exist next to a workout in progress.

| Topic | Rule |
|---|---|
| Date and time | Required, not in the future. `tz_offset_min` is the phone's offset **at that date**, which matters for daylight saving time. |
| Duration | Optional. With a duration, `ended_at = started_at + duration`; otherwise both stay null. |
| Sets | Same values and checks as in §4.2. All are saved as completed, without `completed_at` if the workout was not logged live. |
| Rest timer | Not available |
| Changed start time of a live workout | `ended_at` and every `completed_at` move by the same amount |
| Updating the routine | Not offered |

A saved workout needs at least one set. To remove everything, delete the
workout.

## 9. Deleted exercises

A custom exercise can be deleted while routines still use it. The confirmation
names these routines, and the exercise is removed from them in the same
transaction. Past workouts keep it
([data-model.md §4.1](data-model.md#41-reference-data-bundled-with-the-app)),
and so does a workout in progress.

## 10. Test cases

Rules that decide something (next set, timer start, suggested values, routine
changes) are pure functions in `packages/core` and take the current time as an
argument.

| # | Situation | Expected |
|---|---|---|
| T1 | App is killed right after a set is completed | Set is saved, timer continues after the restart |
| T2 | Working set completed, next open set is a drop | No timer until the last drop is completed |
| T3 | Superset A and B, A1 completed | App moves to B1, no timer |
| T4 | Superset with A: 3 sets, B: 2 sets; A3 completed | Timer starts |
| T5 | Completing set 2 while the rest after set 1 is running | One alert only, for set 2 |
| T6 | Rest extended by 15 seconds, then the app restarts | End time includes the 15 seconds |
| T7 | App opened 10 hours after the last set; user taps "Finish" | `ended_at` is the time of the last completed set |
| T8 | Finished with 2 open sets | Both are gone and not in the statistics |
| T9 | Routine set 8–12 × 60 kg, done 10 × 62.5 kg, routine updated | Target is 8–12 × 62.5 kg |
| T10 | Past workout saved without a duration | Counts in statistics, duration shown as "–" |
| T11 | Past workout for last Monday, while newer ones exist | "Last time" is the session before last Monday |
| T12 | Notification permission denied | Timer runs in the app, no error |

T1, T5 and T12 and the punctuality of the alert also need checks on real
devices, including one Android phone with aggressive battery saving.

## 11. Decisions and open questions

| # | Topic | Proposal | Status |
|---|---|---|---|
| W1 | Open sets when finishing | Removed after a warning (§7) | Proposed |
| W2 | Past and edited workouts | Draft in a local table, saved as a whole (§8) | Proposed |
| W3 | Updating a routine | All or nothing; keeps rep ranges (§7) | Proposed |
| W4 | Forgotten workout | Ask after 4 hours, never end it automatically (§6) | Proposed, to be tuned |
| W5 | General default for rest | 120 seconds (§5.2) | Proposed |
| W6 | `alarmClock` mode on Android | Only if tests show late alerts (§5.5) | Open |
| W7 | Workout in progress with sync | Whether a second device may see or continue it | Open (Phase 3) |
