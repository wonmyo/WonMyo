import {
  DEFAULT_REST_SEC,
  lastActivity,
  matchingSet,
  nextSetValues,
  restAfterSet,
  type SetType,
  type WorkoutSet,
} from '@wonmyo/core';

import { newId } from '@/platform/new-id';
import * as workouts from '@/repositories/workouts';
import type { LoggedExercise, SetValues, Workout } from '@/repositories/workouts';
import { restTimer, setRestTimer } from '@/state/rest-timer';

// One function per user action of docs/design/workout-session.md. Each saves
// at once and throws if that fails, so that the screen can say so.

export function startEmptyWorkout(): void {
  const now = new Date();
  workouts.insertWorkout({
    id: newId(),
    startedAt: now.getTime(),
    tzOffsetMin: -now.getTimezoneOffset(),
  });
}

/** Adds exercises with one working set each, filled in from last time. */
export function addExercises(workout: Workout, exerciseIds: readonly string[]): void {
  const open = { setType: 'working', weightKg: null, reps: null } as const;
  workouts.appendExercises(
    workout.id,
    exerciseIds.map((exerciseId) => {
      const lastTime = workouts.readLastSets(exerciseId, workout.startedAt);
      const last = matchingSet([open], 0, lastTime);
      return {
        id: newId(),
        exerciseId,
        restSec: workouts.readDefaultRestSec(exerciseId) ?? DEFAULT_REST_SEC,
        set: {
          id: newId(),
          setType: open.setType,
          weightKg: last?.weightKg ?? null,
          reps: last?.reps ?? null,
        },
      };
    }),
    Date.now(),
  );
}

export function addSet(exercise: LoggedExercise): void {
  workouts.insertSet(
    exercise.id,
    { id: newId(), ...nextSetValues(exercise.sets) },
    null,
    Date.now(),
  );
}

/**
 * Returns the ID of the new set, which starts with the values of the set before.
 * A drop follows at once, so a running rest ends.
 */
export function addDrop(exercise: LoggedExercise, after: WorkoutSet): string {
  const id = newId();
  const { weightKg, reps } = after;
  workouts.insertSet(exercise.id, { id, setType: 'drop', weightKg, reps }, after.id, Date.now());
  setRestTimer(null);
  return id;
}

export function saveSetValues(set: WorkoutSet, values: Partial<SetValues>): void {
  workouts.updateSet(set.id, values, Date.now());
}

export function changeSetType(set: WorkoutSet, setType: SetType): void {
  workouts.updateSet(set.id, { setType }, Date.now());
}

/** Starts the rest after the set, in place of one that is still running. */
export function completeSet(set: WorkoutSet, values: SetValues): void {
  const now = Date.now();
  if (!workouts.completeSet(set.id, values, now)) return;
  const exercise = workouts
    .readActiveWorkout()
    ?.exercises.find(({ sets }) => sets.some(({ id }) => id === set.id));
  setRestTimer(exercise ? restAfterSet(exercise, set.id, now) : null);
}

export function undoCompleteSet(set: WorkoutSet): void {
  workouts.reopenSet(set.id, Date.now());
  if (restTimer()?.setId === set.id) setRestTimer(null);
}

/** Returns a function that undoes the deletion. */
export function deleteSet(set: WorkoutSet): () => void {
  const now = Date.now();
  workouts.setSetDeleted(set.id, now, now);
  return () => workouts.setSetDeleted(set.id, null, Date.now());
}

/** Returns a function that undoes the deletion. */
export function deleteExercise(exercise: LoggedExercise): () => void {
  const now = Date.now();
  workouts.deleteExercise(exercise.id, now);
  return () => workouts.restoreExercise(exercise.id, now, Date.now());
}

export function moveExercise(workout: Workout, exercise: LoggedExercise, by: -1 | 1): void {
  workouts.moveExercise(workout.id, exercise.id, by, Date.now());
}

export function finishWorkout(workout: Workout): void {
  const now = Date.now();
  workouts.finishWorkout(workout.id, now, now);
  setRestTimer(null);
}

/** For a workout the user forgot to finish: ends it with the last completed set (§6). */
export function finishAtLastSet(workout: Workout): void {
  const endedAt = lastActivity(workout.startedAt, workout.exercises);
  workouts.finishWorkout(workout.id, endedAt, Date.now());
  setRestTimer(null);
}

export function discardWorkout(workout: Workout): void {
  workouts.deleteWorkout(workout.id, Date.now());
  setRestTimer(null);
}

export function countSets(workout: Workout): { completed: number; open: number } {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets);
  const completed = sets.filter((set) => set.isCompleted).length;
  return { completed, open: sets.length - completed };
}
