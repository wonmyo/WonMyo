import {
  BodyRegion,
  BodySide,
  Equipment,
  LoadType,
  MovementPattern,
  MuscleRole,
  type VolumeFactor,
} from '@wonmyo/core';
import { sql } from 'drizzle-orm';
import { check, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { enumValues, isOneOf, optionalSyncColumns, syncColumns } from './columns';

// docs/design/data-model.md §4.1

export const muscles = sqliteTable(
  'muscles',
  {
    id: text('id').primaryKey(),
    nameEn: text('name_en').notNull(),
    nameKo: text('name_ko').notNull(),
    bodySide: text('body_side', { enum: enumValues(BodySide) }).notNull(),
    region: text('region', { enum: enumValues(BodyRegion) }).notNull(),
  },
  (t) => [
    check('muscles_body_side', isOneOf(t.bodySide, BodySide.options)),
    check('muscles_region', isOneOf(t.region, BodyRegion.options)),
  ],
);

/** Built-in exercises (slug) and the user's own (`custom:<uuid>`). */
export const exercises = sqliteTable(
  'exercises',
  {
    id: text('id').primaryKey(),
    nameEn: text('name_en'),
    nameKo: text('name_ko'),
    equipment: text('equipment', { enum: enumValues(Equipment) }).notNull(),
    movementPattern: text('movement_pattern', { enum: enumValues(MovementPattern) }).notNull(),
    loadType: text('load_type', { enum: enumValues(LoadType) })
      .notNull()
      .default('external'),
    volumeFactor: integer('volume_factor').$type<VolumeFactor>().notNull().default(1),
    aliases: text('aliases', { mode: 'json' }).$type<string[]>(),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(false),
    isDeprecated: integer('is_deprecated', { mode: 'boolean' }).notNull().default(false),
    ...optionalSyncColumns,
  },
  (t) => [
    check('exercises_equipment', isOneOf(t.equipment, Equipment.options)),
    check('exercises_movement_pattern', isOneOf(t.movementPattern, MovementPattern.options)),
    check('exercises_load_type', isOneOf(t.loadType, LoadType.options)),
    check('exercises_volume_factor', isOneOf(t.volumeFactor, [1, 2, 4])),
    check('exercises_name', sql`${t.nameEn} is not null or ${t.nameKo} is not null`),
    check('exercises_custom_id', sql`${t.isCustom} = (${t.id} like 'custom:%')`),
    check(
      'exercises_custom_times',
      sql`${t.isCustom} = 0 or (${t.createdAt} is not null and ${t.updatedAt} is not null)`,
    ),
  ],
);

export const exerciseMuscles = sqliteTable(
  'exercise_muscles',
  {
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => exercises.id),
    muscleId: text('muscle_id')
      .notNull()
      .references(() => muscles.id),
    role: text('role', { enum: enumValues(MuscleRole) }).notNull(),
    /** Share of a set: 1.0 for primary, 0.5 for secondary muscles. */
    weight: real('weight').notNull(),
    ...optionalSyncColumns,
  },
  (t) => [
    primaryKey({ columns: [t.exerciseId, t.muscleId] }),
    check('exercise_muscles_role', isOneOf(t.role, MuscleRole.options)),
    check('exercise_muscles_weight', sql`${t.weight} > 0 and ${t.weight} <= 1`),
  ],
);

/** The user's own settings for any exercise, kept apart from library updates. */
export const exercisePreferences = sqliteTable('exercise_preferences', {
  exerciseId: text('exercise_id')
    .primaryKey()
    .references(() => exercises.id),
  defaultRestSec: integer('default_rest_sec'),
  notes: text('notes'),
  ...syncColumns,
});
