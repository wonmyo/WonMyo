import type { LibraryExercise } from '@wonmyo/core';
import { exerciseMuscles, exercises, sessionExercises, sets, workoutSessions } from '@wonmyo/db';
import { and, eq, gte, isNotNull, isNull, max, ne, or } from 'drizzle-orm';

import { db } from '@/db/database';

export interface ListedExercise extends LibraryExercise {
  /** Minutes east of UTC during the last workout, null if never done. */
  lastDoneTzOffsetMin: number | null;
}

/** All exercises that can be chosen, in no particular order. */
export function listExercises(): ListedExercise[] {
  const rows = db
    .select({
      id: exercises.id,
      nameEn: exercises.nameEn,
      nameKo: exercises.nameKo,
      aliases: exercises.aliases,
      equipment: exercises.equipment,
    })
    .from(exercises)
    .where(and(isNull(exercises.deletedAt), eq(exercises.isDeprecated, false)))
    .all();

  const mappings = db
    .select({
      exerciseId: exerciseMuscles.exerciseId,
      muscleId: exerciseMuscles.muscleId,
      role: exerciseMuscles.role,
    })
    .from(exerciseMuscles)
    .where(isNull(exerciseMuscles.deletedAt))
    .all();
  const mappingsOf = new Map<string, typeof mappings>();
  for (const mapping of mappings) {
    const others = mappingsOf.get(mapping.exerciseId);
    if (others) others.push(mapping);
    else mappingsOf.set(mapping.exerciseId, [mapping]);
  }

  // Counted sets only, see docs/design/calculations.md §3. With max(), SQLite
  // takes the other columns from the row that has the maximum.
  const lastDone = db
    .select({
      exerciseId: sessionExercises.exerciseId,
      startedAt: max(workoutSessions.startedAt),
      tzOffsetMin: workoutSessions.tzOffsetMin,
    })
    .from(sets)
    .innerJoin(sessionExercises, eq(sessionExercises.id, sets.sessionExerciseId))
    .innerJoin(workoutSessions, eq(workoutSessions.id, sessionExercises.sessionId))
    .where(
      and(
        isNull(sets.deletedAt),
        isNull(sessionExercises.deletedAt),
        isNull(workoutSessions.deletedAt),
        or(eq(workoutSessions.source, 'manual'), isNotNull(workoutSessions.endedAt)),
        eq(sets.isCompleted, true),
        gte(sets.reps, 1),
        ne(sets.setType, 'warmup'),
      ),
    )
    .groupBy(sessionExercises.exerciseId)
    .all();
  const lastDoneOf = new Map(lastDone.map((row) => [row.exerciseId, row]));

  return rows.map((row) => {
    const muscles = mappingsOf.get(row.id) ?? [];
    const last = lastDoneOf.get(row.id);
    return {
      ...row,
      aliases: row.aliases ?? [],
      primaryMuscles: muscles.filter((m) => m.role === 'primary').map((m) => m.muscleId),
      secondaryMuscles: muscles.filter((m) => m.role === 'secondary').map((m) => m.muscleId),
      lastDoneAt: last?.startedAt ?? null,
      lastDoneTzOffsetMin: last?.tzOffsetMin ?? null,
    };
  });
}
