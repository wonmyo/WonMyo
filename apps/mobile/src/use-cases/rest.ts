import { adjustRest, DEFAULT_REST_SEC } from '@wonmyo/core';

import * as workouts from '@/repositories/workouts';
import type { LoggedExercise } from '@/repositories/workouts';
import { restTimer, setRestTimer } from '@/state/rest-timer';

/** Makes the running rest longer or shorter. */
export function changeRest(bySec: number): void {
  const timer = restTimer();
  if (timer) setRestTimer(adjustRest(timer, bySec, Date.now()));
}

export function endRest(): void {
  setRestTimer(null);
}

export function restTimeOf(exercise: LoggedExercise): number {
  return exercise.restSec ?? DEFAULT_REST_SEC;
}

/** Changes the rest time in this workout, and for later ones if `isDefault`. */
export function saveRestTime(exercise: LoggedExercise, restSec: number, isDefault: boolean): void {
  workouts.updateRestTime(exercise, restSec, isDefault, Date.now());
}
