import type { LoadType, SetType, VolumeFactor } from './enums';

// Formulas from docs/design/calculations.md. `null` means "cannot be
// calculated" and is never replaced by 0.

export interface LoggedSet {
  setType: SetType;
  /** Always kilograms (ADR 0005). Null for bodyweight sets without added weight. */
  weightKg: number | null;
  reps: number;
}

export interface ExerciseLoad {
  loadType: LoadType;
  volumeFactor: VolumeFactor;
}

/** Above this number of reps the estimated 1RM is too unreliable. */
export const MAX_REPS_FOR_1RM = 12;

/** §5.1 Volume of one set in kg. */
export function setVolume(set: LoggedSet, load: ExerciseLoad): number | null {
  if (set.setType === 'warmup' || load.loadType !== 'external' || set.weightKg === null) {
    return null;
  }
  return set.weightKg * set.reps * load.volumeFactor;
}

/** §5.2 Estimated one-rep maximum in kg (Epley). Warm-ups and drops are not used. */
export function estimatedOneRepMax(set: LoggedSet, load: ExerciseLoad): number | null {
  if (set.setType === 'warmup' || set.setType === 'drop') return null;
  if (load.loadType !== 'external' || set.weightKg === null) return null;
  if (set.reps < 1 || set.reps > MAX_REPS_FOR_1RM) return null;
  return set.reps === 1 ? set.weightKg : set.weightKg * (1 + set.reps / 30);
}
