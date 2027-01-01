import { SessionSource, SetType } from '@wonmyo/core';
import { sql } from 'drizzle-orm';
import { check, index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { enumValues, isOneOf, syncColumns } from './columns';
import { exercises } from './library';
import { routineExercises, routines, routineSets } from './routines';

// docs/design/data-model.md §4.2

export const workoutSessions = sqliteTable(
  'workout_sessions',
  {
    id: text('id').primaryKey(),
    routineId: text('routine_id').references(() => routines.id),
    startedAt: integer('started_at').notNull(),
    /** Null while in progress, and for manual sessions without a duration. */
    endedAt: integer('ended_at'),
    durationSec: integer('duration_sec'),
    /** Minutes east of UTC at the time of the workout. */
    tzOffsetMin: integer('tz_offset_min').notNull(),
    source: text('source', { enum: enumValues(SessionSource) }).notNull(),
    notes: text('notes'),
    ...syncColumns,
  },
  (t) => [
    index('workout_sessions_started_at')
      .on(t.startedAt)
      .where(sql`${t.deletedAt} is null`),
    check('workout_sessions_source', isOneOf(t.source, SessionSource.options)),
  ],
);

export const sessionExercises = sqliteTable(
  'session_exercises',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id')
      .notNull()
      .references(() => workoutSessions.id),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    /** The routine row this one was copied from. */
    routineExerciseId: text('routine_exercise_id').references(() => routineExercises.id),
    position: integer('position').notNull(),
    supersetGroup: text('superset_group'),
    restSec: integer('rest_sec'),
    notes: text('notes'),
    ...syncColumns,
  },
  (t) => [
    index('session_exercises_session').on(t.sessionId, t.position),
    index('session_exercises_exercise').on(t.exerciseId, t.sessionId),
  ],
);

export const sets = sqliteTable(
  'sets',
  {
    id: text('id').primaryKey(),
    sessionExerciseId: text('session_exercise_id')
      .notNull()
      .references(() => sessionExercises.id),
    /** The routine row this one was copied from. */
    routineSetId: text('routine_set_id').references(() => routineSets.id),
    position: integer('position').notNull(),
    setType: text('set_type', { enum: enumValues(SetType) }).notNull(),
    /** Lifted, added or helping weight, depending on the exercise's load type. */
    weightKg: real('weight_kg'),
    reps: integer('reps'),
    rpe: real('rpe'),
    rir: integer('rir'),
    isCompleted: integer('is_completed', { mode: 'boolean' }).notNull().default(false),
    /** Null for sets that were logged afterwards. */
    completedAt: integer('completed_at'),
    notes: text('notes'),
    ...syncColumns,
  },
  (t) => [
    index('sets_session_exercise').on(t.sessionExerciseId, t.position),
    check('sets_set_type', isOneOf(t.setType, SetType.options)),
    check('sets_one_effort', sql`${t.rpe} is null or ${t.rir} is null`),
    check(
      'sets_completed_reps',
      sql`${t.isCompleted} = 0 or (${t.reps} is not null and ${t.reps} >= 1)`,
    ),
  ],
);
