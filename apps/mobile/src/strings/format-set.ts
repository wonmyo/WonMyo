import { displayWeight, type SetType, type WeightUnit } from '@wonmyo/core';

import type { LoggedExercise } from '@/repositories/workouts';

import type { Strings } from './en';

interface SetText {
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
}

/** Says what the entered weight means, see docs/design/calculations.md §4. */
export function weightLabel(
  { loadType, volumeFactor, equipment }: LoggedExercise,
  unit: WeightUnit,
  { set }: Strings,
): string {
  if (loadType === 'bodyweight') return set.unit.added(unit);
  if (loadType === 'assisted') return set.unit.help(unit);
  if (volumeFactor === 1) return set.unit.total(unit);
  return equipment === 'dumbbell' ? set.unit.perDumbbell(unit) : set.unit.perSide(unit);
}

/** The values of a set, such as "60 kg × 10". Missing values are shown as "–". */
export function formatSet(
  { weightKg, reps }: SetText,
  { loadType }: Pick<LoggedExercise, 'loadType'>,
  unit: WeightUnit,
  { set }: Strings,
): string {
  if (loadType === 'bodyweight' && !weightKg) return reps === null ? '–' : set.repsCount(reps);
  const weight = weightKg === null ? '–' : `${displayWeight(weightKg, unit)} ${unit}`;
  const sign = loadType === 'bodyweight' ? '+' : loadType === 'assisted' ? '−' : '';
  return `${weightKg === null ? '' : sign}${weight} × ${reps ?? '–'}`;
}

/** The name of a set: warm-ups and drops by their type, all others by number. */
export function setTitle(
  sets: readonly { setType: SetType }[],
  index: number,
  { set }: Strings,
): string {
  const type = sets[index]?.setType ?? 'working';
  if (type === 'warmup' || type === 'drop') return set.type[type];
  const title = set.title(setNumber(sets, index));
  return type === 'failure' ? `${title} · ${set.type.failure}` : title;
}

/** The same, short enough for the start of a line: "W", "D" or the number. */
export function setMark(sets: readonly { setType: SetType }[], index: number): string {
  const type = sets[index]?.setType;
  if (type === 'warmup') return 'W';
  return type === 'drop' ? 'D' : String(setNumber(sets, index));
}

function setNumber(sets: readonly { setType: SetType }[], index: number): number {
  return sets
    .slice(0, index + 1)
    .filter(({ setType }) => setType === 'working' || setType === 'failure').length;
}
