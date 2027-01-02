import type { WorkoutExercise } from './workout';

// Rules of the rest timer, see docs/design/workout-session.md §5.

/** Used if neither the routine nor the exercise has a rest time of its own. */
export const DEFAULT_REST_SEC = 120;
export const REST_STEP_SEC = 15;
export const MAX_REST_SEC = 30 * 60;

export interface RestTimer {
  /** The set that started the rest. */
  setId: string;
  startedAt: number;
  endsAt: number;
}

/**
 * The rest after completing a set. Null if there is none, because the exercise
 * has it turned off or a drop set follows. Supersets are not handled yet.
 */
export function restAfterSet(
  { restSec, sets }: Pick<WorkoutExercise, 'sets'> & { restSec: number | null },
  setId: string,
  completedAt: number,
): RestTimer | null {
  const seconds = restSec ?? DEFAULT_REST_SEC;
  const index = sets.findIndex((set) => set.id === setId);
  const next = sets.slice(index + 1).find((set) => !set.isCompleted);
  if (index < 0 || seconds <= 0 || next?.setType === 'drop') return null;
  return { setId, startedAt: completedAt, endsAt: completedAt + seconds * 1000 };
}

/**
 * Milliseconds until the end, negative after it. Never more than the whole
 * rest, in case the phone's clock was set back.
 */
export function restLeftMs({ startedAt, endsAt }: RestTimer, now: number): number {
  return Math.min(endsAt - now, endsAt - startedAt);
}

/** Makes a rest longer or shorter. One that is already over starts again from now. */
export function adjustRest(timer: RestTimer, bySec: number, now: number): RestTimer {
  const end = now + Math.max(0, restLeftMs(timer, now)) + bySec * 1000;
  return { ...timer, endsAt: Math.max(now, end) };
}
