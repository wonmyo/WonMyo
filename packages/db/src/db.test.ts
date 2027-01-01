import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import Database from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { beforeEach, describe, expect, test } from 'vitest';

import {
  exerciseMuscles,
  exercises,
  migrations,
  muscles,
  routines,
  sessionDrafts,
  sessionExercises,
  sets,
  workoutSessions,
} from './index';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));

function openDatabase() {
  const db = drizzle(new Database(':memory:'));
  db.$client.pragma('foreign_keys = OFF');
  migrate(db, { migrationsFolder });
  db.$client.pragma('foreign_keys = ON');
  return db;
}

const T = 1_798_450_200_000; // 2026-12-28 18:30 in Seoul
const times = { createdAt: T, updatedAt: T };
const customId = 'custom:01a19bea-8380-78b4-a652-e44da7f29e26';

let db: ReturnType<typeof openDatabase>;

beforeEach(() => {
  db = openDatabase();
  db.insert(muscles)
    .values({ id: 'chest', nameEn: 'Chest', nameKo: '가슴', bodySide: 'front', region: 'upper' })
    .run();
  db.insert(exercises)
    .values({
      id: 'barbell-bench-press',
      nameEn: 'Barbell Bench Press',
      nameKo: '바벨 벤치프레스',
      equipment: 'barbell',
      movementPattern: 'push',
      aliases: ['bench', '벤치'],
    })
    .run();
  db.insert(workoutSessions)
    .values({ id: 's1', startedAt: T, tzOffsetMin: 540, source: 'live', ...times })
    .run();
  db.insert(sessionExercises)
    .values({
      id: 'se1',
      sessionId: 's1',
      exerciseId: 'barbell-bench-press',
      position: 0,
      ...times,
    })
    .run();
});

const newSet = { id: 'set1', sessionExerciseId: 'se1', position: 0, setType: 'working' as const };

describe('migrations', () => {
  test('the bundle for the app matches the SQL files', () => {
    const files = readdirSync(migrationsFolder)
      .filter((file) => file.endsWith('.sql'))
      .sort();
    expect(migrations.journal.entries.map((entry) => `${entry.tag}.sql`)).toEqual(files);
    expect(Object.values(migrations.migrations)).toEqual(
      files.map((file) => readFileSync(`${migrationsFolder}/${file}`, 'utf8')),
    );
  });

  test('running them again keeps the data', () => {
    migrate(db, { migrationsFolder });
    expect(db.select().from(workoutSessions).all()).toHaveLength(1);
  });

  test('a failing one changes nothing', () => {
    const folder = mkdtempSync(join(tmpdir(), 'wonmyo-migrations-'));
    try {
      cpSync(migrationsFolder, folder, { recursive: true });
      const { entries } = migrations.journal;
      const broken = { idx: 1, when: Date.now() + 1e9, tag: '0001_broken', breakpoints: true };
      writeFileSync(
        join(folder, 'meta/_journal.json'),
        JSON.stringify({ version: '7', dialect: 'sqlite', entries: [...entries, broken] }),
      );
      writeFileSync(
        join(folder, '0001_broken.sql'),
        'DELETE FROM sets;--> statement-breakpoint\nDELETE FROM session_exercises;--> statement-breakpoint\nALTER TABLE missing ADD x text;',
      );
      expect(() => migrate(db, { migrationsFolder: folder })).toThrow();
      expect(db.select().from(sessionExercises).all()).toHaveLength(1);
    } finally {
      rmSync(folder, { recursive: true });
    }
  });
});

describe('round trips', () => {
  test('a set keeps its unrounded weight', () => {
    const weightKg = 225 * 0.45359237;
    db.insert(sets)
      .values({ ...newSet, weightKg, reps: 5, rir: 2, isCompleted: true, completedAt: T, ...times })
      .run();
    expect(db.select().from(sets).get()).toMatchObject({
      weightKg,
      reps: 5,
      rpe: null,
      rir: 2,
      isCompleted: true,
      completedAt: T,
      deletedAt: null,
    });
  });

  test('aliases are a list and defaults are filled in', () => {
    expect(db.select().from(exercises).get()).toMatchObject({
      aliases: ['bench', '벤치'],
      loadType: 'external',
      volumeFactor: 1,
      isCustom: false,
      isDeprecated: false,
      createdAt: null,
    });
  });
});

describe('rules of data-model.md', () => {
  const custom = {
    id: customId,
    nameKo: '링 푸시업',
    equipment: 'bodyweight',
    movementPattern: 'push',
    isCustom: true,
  } as const;

  test('a custom exercise needs only one name', () => {
    db.insert(exercises)
      .values({ ...custom, ...times })
      .run();
    expect(db.select().from(exercises).where(eq(exercises.id, customId)).get()?.nameEn).toBeNull();
  });

  test.each([
    ['without any name', { ...custom, nameKo: null, ...times }, 'exercises_name'],
    ['without times', custom, 'exercises_custom_times'],
    ['with a slug as id', { ...custom, id: 'ring-push-up', ...times }, 'exercises_custom_id'],
    ['marked as built-in', { ...custom, isCustom: false, ...times }, 'exercises_custom_id'],
  ])('a custom exercise %s is refused', (_name, row, constraint) => {
    expect(() => db.insert(exercises).values(row).run()).toThrow(constraint);
  });

  test.each([
    ['RPE and RIR together', { reps: 5, rpe: 8, rir: 2 }, 'sets_one_effort'],
    ['completed without reps', { isCompleted: true }, 'sets_completed_reps'],
    ['completed with 0 reps', { isCompleted: true, reps: 0 }, 'sets_completed_reps'],
  ])('a set with %s is refused', (_name, values, constraint) => {
    const row = { ...newSet, ...values, ...times };
    expect(() => db.insert(sets).values(row).run()).toThrow(constraint);
  });

  test('an unknown set type is refused', () => {
    const row = { ...newSet, setType: 'superset' as 'working', ...times };
    expect(() => db.insert(sets).values(row).run()).toThrow('sets_set_type');
  });

  test('an open set may still be empty', () => {
    db.insert(sets)
      .values({ ...newSet, ...times })
      .run();
    expect(db.select().from(sets).get()).toMatchObject({ reps: null, isCompleted: false });
  });

  test('a muscle can be assigned to an exercise only once', () => {
    const row = {
      exerciseId: 'barbell-bench-press',
      muscleId: 'chest',
      role: 'primary',
      weight: 1,
    } as const;
    db.insert(exerciseMuscles).values(row).run();
    expect(() => db.insert(exerciseMuscles).values(row).run()).toThrow('UNIQUE');
  });

  test('there is at most one draft', () => {
    const draft = { payload: { exercises: [] }, updatedAt: T };
    db.insert(sessionDrafts)
      .values({ id: 1, ...draft })
      .run();
    expect(db.select().from(sessionDrafts).get()?.payload).toEqual({ exercises: [] });
    expect(() =>
      db
        .insert(sessionDrafts)
        .values({ id: 2, ...draft })
        .run(),
    ).toThrow('session_drafts_single');
  });

  test('rows must point to existing rows', () => {
    const row = { id: 's2', routineId: 'missing', startedAt: T, tzOffsetMin: 0 } as const;
    expect(() =>
      db
        .insert(workoutSessions)
        .values({ ...row, source: 'manual', ...times })
        .run(),
    ).toThrow('FOREIGN KEY');
  });

  test('a soft-deleted routine can still be referred to', () => {
    db.insert(routines)
      .values({ id: 'r1', name: 'Push day', position: 0, ...times })
      .run();
    db.update(workoutSessions).set({ routineId: 'r1' }).run();
    db.update(routines).set({ deletedAt: T }).run();
    expect(db.select().from(workoutSessions).get()?.routineId).toBe('r1');
  });
});

describe('indexes', () => {
  const plan = (query: string) =>
    (db.$client.prepare(`explain query plan ${query}`).all() as { detail: string }[])
      .map((row) => row.detail)
      .join('\n');

  test.each([
    [
      'calendar',
      'select * from workout_sessions where deleted_at is null and started_at > 0 order by started_at',
      'workout_sessions_started_at',
    ],
    [
      'history of an exercise',
      "select * from session_exercises where exercise_id = 'x'",
      'session_exercises_exercise',
    ],
    [
      'sets of an exercise in order',
      "select * from sets where session_exercise_id = 'x' order by position",
      'sets_session_exercise',
    ],
  ])('%s uses its index', (_name, query, index) => {
    const detail = plan(query);
    expect(detail).toContain(index);
    expect(detail).not.toContain('TEMP B-TREE');
  });
});
