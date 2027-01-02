import type { SetType } from './enums';
import { setVolume, type ExerciseLoad } from './sets';

// Rules of a workout, see docs/design/workout-session.md. They look only at
// what they need, so the app can pass in its own, richer objects.

export interface WorkoutSet {
  id: string;
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  isCompleted: boolean;
  /** Null for open sets and for sets that were logged afterwards. */
  completedAt: number | null;
}

export interface WorkoutExercise<S extends WorkoutSet = WorkoutSet> extends ExerciseLoad {
  id: string;
  sets: readonly S[];
}

type SetValues = Pick<WorkoutSet, 'setType' | 'weightKg' | 'reps'>;

/** After this time without activity the user probably forgot to finish (§6). */
export const FORGOTTEN_AFTER_MS = 4 * 60 * 60 * 1000;

/**
 * The set to do now: the first open one after the set completed last, then any
 * open one above it. Null if no set is open. Supersets are not handled yet.
 */
export function currentSet<S extends WorkoutSet>(
  exercises: readonly WorkoutExercise<S>[],
): S | null {
  const sets = exercises.flatMap((exercise) => exercise.sets);
  let last = -1;
  let lastAt = -Infinity;
  sets.forEach(({ completedAt }, index) => {
    if (completedAt !== null && completedAt >= lastAt) {
      last = index;
      lastAt = completedAt;
    }
  });
  return (
    [...sets.slice(last + 1), ...sets.slice(0, last + 1)].find((set) => !set.isCompleted) ?? null
  );
}

/** The set of an earlier workout with the same type and the same place among them (§3). */
export function matchingSet<S extends SetValues>(
  sets: readonly SetValues[],
  index: number,
  lastTime: readonly S[],
): S | null {
  const type = sets[index]?.setType;
  const order = sets.slice(0, index).filter((set) => set.setType === type).length;
  return lastTime.filter((set) => set.setType === type)[order] ?? null;
}

/** Values of a set added at the end: those of the last set that is not a drop (§4.1). */
export function nextSetValues(sets: readonly SetValues[]): SetValues {
  const { setType, weightKg, reps } = sets.findLast((set) => set.setType !== 'drop') ?? {
    setType: 'working',
    weightKg: null,
    reps: null,
  };
  return { setType, weightKg, reps };
}

/** The latest completed set, or the start if there is none. */
export function lastActivity(startedAt: number, exercises: readonly WorkoutExercise[]): number {
  return exercises
    .flatMap((exercise) => exercise.sets)
    .reduce((latest, set) => Math.max(latest, set.completedAt ?? startedAt), startedAt);
}

export interface WorkoutTotals {
  /** Counted sets that are not drops. */
  sets: number;
  /** In kg, null if no exercise has a volume. */
  volumeKg: number | null;
}

/** Totals of a workout, see docs/design/calculations.md §5.1. */
export function workoutTotals(exercises: readonly WorkoutExercise[]): WorkoutTotals {
  const totals: WorkoutTotals = { sets: 0, volumeKg: null };
  for (const exercise of exercises) {
    for (const { isCompleted, reps, setType, weightKg } of exercise.sets) {
      if (!isCompleted || reps === null || reps < 1 || setType === 'warmup') continue;
      if (setType !== 'drop') totals.sets += 1;
      const volume = setVolume({ setType, weightKg, reps }, exercise);
      if (volume !== null) totals.volumeKg = (totals.volumeKg ?? 0) + volume;
    }
  }
  return totals;
}
