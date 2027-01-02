import type { LoadType } from './enums';

// Set entry, see docs/design/workout-session.md §4.2.

export const MAX_WEIGHT_KG = 1000;
export const MAX_REPS = 999;

/** What the user typed: a number, nothing (`null`), or something else. */
export type Entered = number | null | 'invalid';

/** Reads a number of 0 or more. Both `.` and `,` separate the decimals. */
export function parseNumber(text: string): Entered {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return /^(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed) ? Number(trimmed.replace(',', '.')) : 'invalid';
}

/** Whether the weight may be stored with a set that is still open. */
export function isValidWeight(weightKg: Entered): weightKg is number | null {
  return (
    weightKg !== 'invalid' && (weightKg === null || (weightKg >= 0 && weightKg <= MAX_WEIGHT_KG))
  );
}

/** Whether the reps may be stored with a set that is still open. */
export function isValidReps(reps: Entered): reps is number | null {
  return (
    reps !== 'invalid' &&
    (reps === null || (Number.isInteger(reps) && reps >= 1 && reps <= MAX_REPS))
  );
}

/** Whether a set with this weight can be completed. */
export function isCompleteWeight(weightKg: Entered, loadType: LoadType): weightKg is number | null {
  return isValidWeight(weightKg) && (weightKg !== null || loadType === 'bodyweight');
}

/** Whether a set with these reps can be completed. */
export function isCompleteReps(reps: Entered): reps is number {
  return isValidReps(reps) && reps !== null;
}

/** One tap on `-` or `+`, kept between the limits. Nothing entered counts as 0. */
export function stepValue(value: Entered, step: number, min: number, max: number): number {
  const start = typeof value === 'number' ? value : 0;
  // Steps such as 2.5 added to 61.3 must not leave a trace like 63.799999.
  const next = Math.round((start + step) * 100) / 100;
  return Math.min(max, Math.max(min, next));
}
