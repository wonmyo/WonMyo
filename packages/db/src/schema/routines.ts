import { SetType } from '@wonmyo/core';
import { check, index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { enumValues, isOneOf, syncColumns } from './columns';
import { exercises } from './library';

// docs/design/data-model.md §4.3: the same structure as the logs, but with
// targets instead of results.

export const routines = sqliteTable('routines', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  notes: text('notes'),
  position: integer('position').notNull(),
  ...syncColumns,
});

export const routineExercises = sqliteTable(
  'routine_exercises',
  {
    id: text('id').primaryKey(),
    routineId: text('routine_id')
      .notNull()
      .references(() => routines.id),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    position: integer('position').notNull(),
    supersetGroup: text('superset_group'),
    /** Null means the default of the exercise or the app. */
    restSec: integer('rest_sec'),
    notes: text('notes'),
    ...syncColumns,
  },
  (t) => [
    index('routine_exercises_routine').on(t.routineId, t.position),
    index('routine_exercises_exercise').on(t.exerciseId),
  ],
);

export const routineSets = sqliteTable(
  'routine_sets',
  {
    id: text('id').primaryKey(),
    routineExerciseId: text('routine_exercise_id')
      .notNull()
      .references(() => routineExercises.id),
    position: integer('position').notNull(),
    setType: text('set_type', { enum: enumValues(SetType) }).notNull(),
    /** Null means "as last time". */
    targetWeightKg: real('target_weight_kg'),
    targetRepsMin: integer('target_reps_min'),
    targetRepsMax: integer('target_reps_max'),
    targetRpe: real('target_rpe'),
    ...syncColumns,
  },
  (t) => [
    index('routine_sets_routine_exercise').on(t.routineExerciseId, t.position),
    check('routine_sets_set_type', isOneOf(t.setType, SetType.options)),
  ],
);
