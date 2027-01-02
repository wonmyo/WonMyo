import type { ExerciseEntry, MuscleEntry } from '@wonmyo/core';
import { and, eq, notInArray, notLike, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import { exerciseMuscles, exercises, muscles } from './schema';

/** The content of `packages/exercises`. */
export interface Library {
  /** Positive 32-bit number that changes with the content. */
  version: number;
  muscles: readonly MuscleEntry[];
  exercises: readonly ExerciseEntry[];
}

/** Share of a set, see docs/design/exercise-library.md §4. */
const WEIGHT = { primary: 1, secondary: 0.5 } as const;

/**
 * Brings the built-in muscles and exercises up to date, see
 * docs/design/exercise-library.md §7. Does nothing if this version has already
 * been applied. Custom exercises and the user's preferences are never touched.
 */
export function applyLibrary(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any driver will do
  db: BaseSQLiteDatabase<'sync', any, any>,
  library: Library,
): void {
  const applied = db.get<{ user_version: number }>(sql`PRAGMA user_version`);
  if (applied.user_version === library.version) return;

  db.transaction((tx) => {
    tx.insert(muscles)
      .values(
        library.muscles.map((muscle) => ({
          id: muscle.id,
          nameEn: muscle.name_en,
          nameKo: muscle.name_ko,
          bodySide: muscle.body_side,
          region: muscle.region,
        })),
      )
      .onConflictDoUpdate({
        target: muscles.id,
        set: {
          nameEn: sql`excluded.name_en`,
          nameKo: sql`excluded.name_ko`,
          bodySide: sql`excluded.body_side`,
          region: sql`excluded.region`,
        },
      })
      .run();

    tx.insert(exercises)
      .values(
        library.exercises.map((exercise) => ({
          id: exercise.id,
          nameEn: exercise.name_en,
          nameKo: exercise.name_ko,
          equipment: exercise.equipment,
          movementPattern: exercise.movement_pattern,
          loadType: exercise.load_type,
          volumeFactor: exercise.volume_factor,
          aliases: exercise.aliases,
          isDeprecated: exercise.is_deprecated,
        })),
      )
      .onConflictDoUpdate({
        target: exercises.id,
        set: {
          nameEn: sql`excluded.name_en`,
          nameKo: sql`excluded.name_ko`,
          equipment: sql`excluded.equipment`,
          movementPattern: sql`excluded.movement_pattern`,
          loadType: sql`excluded.load_type`,
          volumeFactor: sql`excluded.volume_factor`,
          aliases: sql`excluded.aliases`,
          isDeprecated: sql`excluded.is_deprecated`,
        },
      })
      .run();

    // Released exercises never disappear, but one from a development version
    // can. Logs may refer to it, so it is hidden, not deleted.
    const ids = library.exercises.map((exercise) => exercise.id);
    tx.update(exercises)
      .set({ isDeprecated: true })
      .where(and(eq(exercises.isCustom, false), notInArray(exercises.id, ids)))
      .run();

    tx.delete(exerciseMuscles).where(notLike(exerciseMuscles.exerciseId, 'custom:%')).run();
    tx.insert(exerciseMuscles)
      .values(
        library.exercises.flatMap((exercise) =>
          (['primary', 'secondary'] as const).flatMap((role) =>
            exercise[`${role}_muscles`].map((muscleId) => ({
              exerciseId: exercise.id,
              muscleId,
              role,
              weight: WEIGHT[role],
            })),
          ),
        ),
      )
      .run();

    // Part of the transaction, so the number always matches the content.
    tx.run(sql.raw(`PRAGMA user_version = ${library.version}`));
  });
}
