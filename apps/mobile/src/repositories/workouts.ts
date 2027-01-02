import type { SetType, WorkoutExercise, WorkoutSet } from '@wonmyo/core';
import {
  exercisePreferences,
  exercises,
  routines,
  sessionExercises,
  sets,
  workoutSessions,
} from '@wonmyo/db';
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, ne, or } from 'drizzle-orm';

import { db } from '@/db/database';

// Every function that writes is one transaction, see
// docs/design/workout-session.md §4.1.

export interface LoggedExercise extends WorkoutExercise {
  exerciseId: string;
  nameEn: string | null;
  nameKo: string | null;
  equipment: (typeof exercises.$inferSelect)['equipment'];
  /** 0 if the rest timer is off. Null means the general default. */
  restSec: number | null;
}

export interface Workout {
  id: string;
  /** Null for a workout that was started empty. */
  routineName: string | null;
  startedAt: number;
  endedAt: number | null;
  durationSec: number | null;
  exercises: LoggedExercise[];
}

export interface SetValues {
  weightKg: number | null;
  reps: number | null;
}

export interface NewSet extends SetValues {
  id: string;
  setType: SetType;
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const isInProgress = and(
  eq(workoutSessions.source, 'live'),
  isNull(workoutSessions.endedAt),
  isNull(workoutSessions.deletedAt),
);

// --- Reading ---------------------------------------------------------------

export function readActiveWorkout(): Workout | null {
  return readWorkoutWhere(isInProgress);
}

export function readWorkout(id: string): Workout | null {
  return readWorkoutWhere(and(eq(workoutSessions.id, id), isNull(workoutSessions.deletedAt)));
}

function readWorkoutWhere(condition: typeof isInProgress): Workout | null {
  const session = db
    .select({
      id: workoutSessions.id,
      routineName: routines.name,
      startedAt: workoutSessions.startedAt,
      endedAt: workoutSessions.endedAt,
      durationSec: workoutSessions.durationSec,
    })
    .from(workoutSessions)
    .leftJoin(routines, eq(routines.id, workoutSessions.routineId))
    .where(condition)
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1)
    .get();
  if (!session) return null;

  // A custom exercise deleted in the meantime stays in the workout (§9).
  const rows = db
    .select({
      id: sessionExercises.id,
      exerciseId: sessionExercises.exerciseId,
      nameEn: exercises.nameEn,
      nameKo: exercises.nameKo,
      equipment: exercises.equipment,
      loadType: exercises.loadType,
      volumeFactor: exercises.volumeFactor,
      restSec: sessionExercises.restSec,
    })
    .from(sessionExercises)
    .innerJoin(exercises, eq(exercises.id, sessionExercises.exerciseId))
    .where(and(eq(sessionExercises.sessionId, session.id), isNull(sessionExercises.deletedAt)))
    .orderBy(asc(sessionExercises.position))
    .all();

  const setRows = db
    .select({
      id: sets.id,
      sessionExerciseId: sets.sessionExerciseId,
      setType: sets.setType,
      weightKg: sets.weightKg,
      reps: sets.reps,
      isCompleted: sets.isCompleted,
      completedAt: sets.completedAt,
    })
    .from(sets)
    .innerJoin(sessionExercises, eq(sessionExercises.id, sets.sessionExerciseId))
    .where(and(eq(sessionExercises.sessionId, session.id), isNull(sets.deletedAt)))
    .orderBy(asc(sets.position))
    .all();

  return {
    ...session,
    exercises: rows.map((row) => ({
      ...row,
      sets: setRows
        .filter((set) => set.sessionExerciseId === row.id)
        .map(({ sessionExerciseId: _, ...set }): WorkoutSet => set),
    })),
  };
}

/**
 * The completed sets of an exercise in its most recent finished workout that
 * started before `before` and has a counted set of it (§3).
 */
export function readLastSets(exerciseId: string, before: number): WorkoutSet[] {
  const ofExercise = and(
    eq(sessionExercises.exerciseId, exerciseId),
    isNull(sessionExercises.deletedAt),
    isNull(sets.deletedAt),
    eq(sets.isCompleted, true),
    gte(sets.reps, 1),
  );
  const last = db
    .select({ id: workoutSessions.id })
    .from(sets)
    .innerJoin(sessionExercises, eq(sessionExercises.id, sets.sessionExerciseId))
    .innerJoin(workoutSessions, eq(workoutSessions.id, sessionExercises.sessionId))
    .where(
      and(
        ofExercise,
        ne(sets.setType, 'warmup'),
        isNull(workoutSessions.deletedAt),
        or(eq(workoutSessions.source, 'manual'), isNotNull(workoutSessions.endedAt)),
        lt(workoutSessions.startedAt, before),
      ),
    )
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1)
    .get();
  if (!last) return [];

  return db
    .select({
      id: sets.id,
      setType: sets.setType,
      weightKg: sets.weightKg,
      reps: sets.reps,
      isCompleted: sets.isCompleted,
      completedAt: sets.completedAt,
    })
    .from(sets)
    .innerJoin(sessionExercises, eq(sessionExercises.id, sets.sessionExerciseId))
    .where(and(ofExercise, eq(sessionExercises.sessionId, last.id)))
    .orderBy(asc(sessionExercises.position), asc(sets.position))
    .all();
}

/** The user's own rest time for an exercise, if there is one. */
export function readDefaultRestSec(exerciseId: string): number | null {
  const row = db
    .select({ restSec: exercisePreferences.defaultRestSec })
    .from(exercisePreferences)
    .where(
      and(eq(exercisePreferences.exerciseId, exerciseId), isNull(exercisePreferences.deletedAt)),
    )
    .get();
  return row?.restSec ?? null;
}

// --- The workout in progress, for screens ----------------------------------

const listeners = new Set<() => void>();
let snapshot: Workout | null | undefined;

/** The same object until the next write, as React expects of a store. */
export function activeWorkoutSnapshot(): Workout | null {
  snapshot ??= readActiveWorkout();
  return snapshot;
}

export function subscribeToActiveWorkout(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) snapshot = undefined;
  };
}

/** Runs a transaction and then tells the screens to read again. */
function write<T>(action: (tx: Transaction) => T): T {
  const result = db.transaction(action);
  snapshot = undefined;
  for (const listener of listeners) listener();
  return result;
}

// --- Writing ---------------------------------------------------------------

export function insertWorkout(workout: { id: string; startedAt: number; tzOffsetMin: number }) {
  write((tx) => {
    if (tx.select({ id: workoutSessions.id }).from(workoutSessions).where(isInProgress).get()) {
      throw new Error('A workout is already in progress');
    }
    tx.insert(workoutSessions)
      .values({
        ...workout,
        source: 'live',
        createdAt: workout.startedAt,
        updatedAt: workout.startedAt,
      })
      .run();
  });
}

/** Adds exercises with one set each at the end of a workout. */
export function appendExercises(
  sessionId: string,
  added: readonly { id: string; exerciseId: string; restSec: number; set: NewSet }[],
  now: number,
): void {
  write((tx) => {
    const last = tx
      .select({ position: sessionExercises.position })
      .from(sessionExercises)
      .where(eq(sessionExercises.sessionId, sessionId))
      .orderBy(desc(sessionExercises.position))
      .limit(1)
      .get();
    added.forEach(({ id, exerciseId, restSec, set }, index) => {
      const times = { createdAt: now, updatedAt: now };
      const position = (last?.position ?? -1) + 1 + index;
      tx.insert(sessionExercises)
        .values({ id, sessionId, exerciseId, restSec, position, ...times })
        .run();
      tx.insert(sets)
        .values({ ...set, sessionExerciseId: id, position: 0, ...times })
        .run();
    });
  });
}

/** Adds an open set after the given one, or at the end. */
export function insertSet(
  sessionExerciseId: string,
  set: NewSet,
  afterSetId: string | null,
  now: number,
): void {
  write((tx) => {
    const ids = tx
      .select({ id: sets.id })
      .from(sets)
      .where(eq(sets.sessionExerciseId, sessionExerciseId))
      .orderBy(asc(sets.position))
      .all()
      .map(({ id }) => id);
    const index = afterSetId === null ? ids.length : ids.indexOf(afterSetId) + 1;
    // Deleted sets keep their place too, so that undoing a deletion works.
    ids.slice(index).forEach((id, offset) => {
      tx.update(sets)
        .set({ position: index + 1 + offset, updatedAt: now })
        .where(eq(sets.id, id))
        .run();
    });
    tx.insert(sets)
      .values({ ...set, sessionExerciseId, position: index, createdAt: now, updatedAt: now })
      .run();
  });
}

export function updateSet(
  id: string,
  values: Partial<SetValues & { setType: SetType }>,
  now: number,
): void {
  write((tx) => {
    tx.update(sets)
      .set({ ...values, updatedAt: now })
      .where(eq(sets.id, id))
      .run();
  });
}

/** Returns false without an effect if the set is already completed. */
export function completeSet(id: string, values: SetValues, now: number): boolean {
  return write((tx) => {
    const { changes } = tx
      .update(sets)
      .set({ ...values, isCompleted: true, completedAt: now, updatedAt: now })
      .where(and(eq(sets.id, id), eq(sets.isCompleted, false)))
      .run();
    return changes > 0;
  });
}

export function reopenSet(id: string, now: number): void {
  write((tx) => {
    tx.update(sets)
      .set({ isCompleted: false, completedAt: null, updatedAt: now })
      .where(eq(sets.id, id))
      .run();
  });
}

/** Pass `null` to undo the deletion. */
export function setSetDeleted(id: string, deletedAt: number | null, now: number): void {
  write((tx) => {
    tx.update(sets).set({ deletedAt, updatedAt: now }).where(eq(sets.id, id)).run();
  });
}

/** Deletes an exercise with its sets. */
export function deleteExercise(id: string, now: number): void {
  write((tx) => {
    const values = { deletedAt: now, updatedAt: now };
    tx.update(sets)
      .set(values)
      .where(and(eq(sets.sessionExerciseId, id), isNull(sets.deletedAt)))
      .run();
    tx.update(sessionExercises).set(values).where(eq(sessionExercises.id, id)).run();
  });
}

/** Undoes `deleteExercise`. Sets that had been deleted before stay deleted. */
export function restoreExercise(id: string, deletedAt: number, now: number): void {
  write((tx) => {
    const values = { deletedAt: null, updatedAt: now };
    tx.update(sets)
      .set(values)
      .where(and(eq(sets.sessionExerciseId, id), eq(sets.deletedAt, deletedAt)))
      .run();
    tx.update(sessionExercises).set(values).where(eq(sessionExercises.id, id)).run();
  });
}

/** Moves an exercise one place up (-1) or down (1). */
export function moveExercise(sessionId: string, id: string, by: -1 | 1, now: number): void {
  write((tx) => {
    const rows = tx
      .select({ id: sessionExercises.id, position: sessionExercises.position })
      .from(sessionExercises)
      .where(and(eq(sessionExercises.sessionId, sessionId), isNull(sessionExercises.deletedAt)))
      .orderBy(asc(sessionExercises.position))
      .all();
    const index = rows.findIndex((row) => row.id === id);
    const moved = rows[index];
    const other = rows[index + by];
    if (!moved || !other) return;
    for (const [row, position] of [
      [moved, other.position],
      [other, moved.position],
    ] as const) {
      tx.update(sessionExercises)
        .set({ position, updatedAt: now })
        .where(eq(sessionExercises.id, row.id))
        .run();
    }
  });
}

/** Changes the rest time in this workout, and as the exercise's default if wanted (§5.2). */
export function updateRestTime(
  { id, exerciseId }: Pick<LoggedExercise, 'id' | 'exerciseId'>,
  restSec: number,
  isDefault: boolean,
  now: number,
): void {
  write((tx) => {
    tx.update(sessionExercises)
      .set({ restSec, updatedAt: now })
      .where(eq(sessionExercises.id, id))
      .run();
    if (!isDefault) return;
    const values = { defaultRestSec: restSec, updatedAt: now, deletedAt: null };
    tx.insert(exercisePreferences)
      .values({ exerciseId, createdAt: now, ...values })
      .onConflictDoUpdate({ target: exercisePreferences.exerciseId, set: values })
      .run();
  });
}

/** Ends a workout and removes what was not done (§7). */
export function finishWorkout(id: string, endedAt: number, now: number): void {
  write((tx) => {
    const session = tx
      .select({ startedAt: workoutSessions.startedAt })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.id, id), isInProgress))
      .get();
    if (!session) return;

    const deleted = { deletedAt: now, updatedAt: now };
    const own = tx
      .select({ id: sessionExercises.id })
      .from(sessionExercises)
      .where(and(eq(sessionExercises.sessionId, id), isNull(sessionExercises.deletedAt)))
      .all()
      .map((row) => row.id);
    const done = tx
      .selectDistinct({ id: sets.sessionExerciseId })
      .from(sets)
      .where(
        and(
          inArray(sets.sessionExerciseId, own),
          isNull(sets.deletedAt),
          eq(sets.isCompleted, true),
        ),
      )
      .all()
      .map((row) => row.id);
    if (done.length === 0) throw new Error('A workout without a completed set cannot be finished');

    tx.update(sets)
      .set(deleted)
      .where(
        and(
          inArray(sets.sessionExerciseId, own),
          isNull(sets.deletedAt),
          eq(sets.isCompleted, false),
        ),
      )
      .run();
    const empty = own.filter((exercise) => !done.includes(exercise));
    tx.update(sessionExercises).set(deleted).where(inArray(sessionExercises.id, empty)).run();

    // The phone's clock may have been set back during the workout.
    const end = Math.max(endedAt, session.startedAt);
    tx.update(workoutSessions)
      .set({
        endedAt: end,
        durationSec: Math.round((end - session.startedAt) / 1000),
        updatedAt: now,
      })
      .where(eq(workoutSessions.id, id))
      .run();
  });
}

/** Deletes a workout with everything in it. */
export function deleteWorkout(id: string, now: number): void {
  write((tx) => {
    const deleted = { deletedAt: now, updatedAt: now };
    const own = tx
      .select({ id: sessionExercises.id })
      .from(sessionExercises)
      .where(and(eq(sessionExercises.sessionId, id), isNull(sessionExercises.deletedAt)))
      .all()
      .map((row) => row.id);
    tx.update(sets)
      .set(deleted)
      .where(and(inArray(sets.sessionExerciseId, own), isNull(sets.deletedAt)))
      .run();
    tx.update(sessionExercises).set(deleted).where(inArray(sessionExercises.id, own)).run();
    tx.update(workoutSessions).set(deleted).where(eq(workoutSessions.id, id)).run();
  });
}
