import { eq } from 'drizzle-orm';
import { beforeEach, expect, test } from 'vitest';

import {
  applyLibrary,
  exerciseMuscles,
  exercisePreferences,
  exercises,
  muscles,
  type Library,
} from './index';
import { openTestDatabase } from './testing';

const bench: Library['exercises'][number] = {
  id: 'barbell-bench-press',
  name_en: 'Barbell Bench Press',
  name_ko: '바벨 벤치프레스',
  aliases: ['bench'],
  equipment: 'barbell',
  movement_pattern: 'push',
  load_type: 'external',
  volume_factor: 1,
  primary_muscles: ['chest'],
  secondary_muscles: ['triceps'],
  is_deprecated: false,
};
const pushUp: typeof bench = { ...bench, id: 'push-up', name_en: 'Push-Up', name_ko: '푸시업' };
const library: Library = {
  version: 1,
  muscles: [
    { id: 'chest', name_en: 'Chest', name_ko: '가슴', region: 'upper', body_side: 'front' },
    { id: 'triceps', name_en: 'Triceps', name_ko: '삼두근', region: 'upper', body_side: 'back' },
  ],
  exercises: [bench, pushUp],
};

const times = { createdAt: 1, updatedAt: 1 };
const customId = 'custom:01a19bea-8380-78b4-a652-e44da7f29e26';

let db: ReturnType<typeof openTestDatabase>;
const find = (id: string) => db.select().from(exercises).where(eq(exercises.id, id)).get();
const mappings = (id: string) =>
  db
    .select({
      muscleId: exerciseMuscles.muscleId,
      role: exerciseMuscles.role,
      weight: exerciseMuscles.weight,
    })
    .from(exerciseMuscles)
    .where(eq(exerciseMuscles.exerciseId, id))
    .orderBy(exerciseMuscles.muscleId)
    .all();

beforeEach(() => {
  db = openTestDatabase();
  applyLibrary(db, library);
});

test('fills an empty database', () => {
  expect(db.select().from(muscles).all()).toHaveLength(2);
  expect(find('barbell-bench-press')).toMatchObject({
    nameKo: '바벨 벤치프레스',
    aliases: ['bench'],
    isCustom: false,
    isDeprecated: false,
    createdAt: null,
  });
  expect(mappings('barbell-bench-press')).toEqual([
    { muscleId: 'chest', role: 'primary', weight: 1 },
    { muscleId: 'triceps', role: 'secondary', weight: 0.5 },
  ]);
});

test('does nothing when the version was already applied', () => {
  applyLibrary(db, { ...library, exercises: [{ ...bench, name_en: 'Changed' }] });
  expect(find('barbell-bench-press')?.nameEn).toBe('Barbell Bench Press');
});

test('a new version corrects entries and leaves user data alone', () => {
  db.insert(exercises)
    .values({
      id: customId,
      nameKo: '링 푸시업',
      equipment: 'other',
      movementPattern: 'push',
      isCustom: true,
      ...times,
    })
    .run();
  db.insert(exerciseMuscles)
    .values({ exerciseId: customId, muscleId: 'chest', role: 'primary', weight: 1, ...times })
    .run();
  db.insert(exercisePreferences)
    .values({ exerciseId: 'barbell-bench-press', defaultRestSec: 180, ...times })
    .run();

  const corrected = { ...bench, name_en: 'Bench', secondary_muscles: [] };
  applyLibrary(db, { ...library, version: 2, exercises: [corrected, pushUp] });

  expect(find('barbell-bench-press')?.nameEn).toBe('Bench');
  expect(mappings('barbell-bench-press')).toHaveLength(1);
  expect(find(customId)).toMatchObject({ nameKo: '링 푸시업', isDeprecated: false });
  expect(mappings(customId)).toHaveLength(1);
  expect(db.select().from(exercisePreferences).get()?.defaultRestSec).toBe(180);
});

test('an exercise that is no longer in the library is hidden, not deleted', () => {
  applyLibrary(db, { ...library, version: 2, exercises: [bench] });
  expect(find('push-up')?.isDeprecated).toBe(true);
  applyLibrary(db, { ...library, version: 3 });
  expect(find('push-up')?.isDeprecated).toBe(false);
});

test('a failure changes nothing and is tried again next time', () => {
  const broken = { ...bench, name_en: 'Broken', primary_muscles: ['missing'] };
  expect(() => applyLibrary(db, { ...library, version: 2, exercises: [broken] })).toThrow();
  expect(find('barbell-bench-press')?.nameEn).toBe('Barbell Bench Press');
  expect(mappings('barbell-bench-press')).toHaveLength(2);
  applyLibrary(db, { ...library, version: 2, exercises: [{ ...bench, name_en: 'Fixed' }] });
  expect(find('barbell-bench-press')?.nameEn).toBe('Fixed');
});
