import { z } from 'zod';

import { BodyRegion, BodySide, Equipment, LoadType, MovementPattern, VolumeFactor } from './enums';

/** Lowercase ASCII words joined by `-`, see ADR 0006. */
export const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** One muscle of the closed list, see docs/design/exercise-library.md §3. */
export interface MuscleEntry {
  id: string;
  name_en: string;
  name_ko: string;
  region: BodyRegion;
  body_side: BodySide;
}

/** One file of the built-in library, see docs/design/exercise-library.md §5. */
export const ExerciseEntry = z
  .strictObject({
    id: Slug,
    name_en: z.string().min(1),
    name_ko: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    equipment: Equipment,
    movement_pattern: MovementPattern,
    load_type: LoadType,
    volume_factor: VolumeFactor,
    primary_muscles: z.array(Slug).min(1).max(3),
    secondary_muscles: z.array(Slug).max(4),
    is_deprecated: z.boolean(),
  })
  .refine(
    (entry) => {
      const muscles = [...entry.primary_muscles, ...entry.secondary_muscles];
      return new Set(muscles).size === muscles.length;
    },
    { message: 'A muscle is listed twice' },
  );
export type ExerciseEntry = z.infer<typeof ExerciseEntry>;
