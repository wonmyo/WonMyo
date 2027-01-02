import { describe, expect, test } from 'vitest';

import type { SetType } from './enums';
import {
  currentSet,
  lastActivity,
  matchingSet,
  nextSetValues,
  workoutTotals,
  type WorkoutExercise,
  type WorkoutSet,
} from './workout';

const set = (
  id: string,
  completedAt: number | null = null,
  values: Partial<WorkoutSet> = {},
): WorkoutSet => ({
  id,
  setType: 'working',
  weightKg: 60,
  reps: 10,
  isCompleted: completedAt !== null,
  completedAt,
  ...values,
});

const exercise = (sets: WorkoutSet[], load: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  id: 'exercise',
  loadType: 'external',
  volumeFactor: 1,
  sets,
  ...load,
});

describe('currentSet', () => {
  test.each([
    ['the first set of a new workout', [[set('a1'), set('a2')]], 'a1'],
    ['the next set of the exercise', [[set('a1', 1), set('a2')], [set('b1')]], 'a2'],
    ['then the exercises below', [[set('a1')], [set('b1', 1)], [set('c1')]], 'c1'],
    ['then any open set above', [[set('a1', 1), set('a2')], [set('b1', 2)]], 'a2'],
    [
      'after the set completed last',
      [
        [set('a1', 2), set('a2')],
        [set('b1', 1), set('b2')],
      ],
      'a2',
    ],
    ['nothing when all are done', [[set('a1', 1)]], undefined],
    ['nothing without exercises', [], undefined],
  ])('%s', (_name, exercises, expected) => {
    expect(currentSet(exercises.map((sets) => exercise(sets)))?.id).toBe(expected);
  });
});

test('sets match those of last time by type and order', () => {
  const typed = (types: SetType[]) => types.map((setType, i) => set(String(i), null, { setType }));
  const now = typed(['warmup', 'working', 'working', 'failure']);
  const lastTime = typed(['working', 'drop', 'working']);
  expect(now.map((_, index) => matchingSet(now, index, lastTime)?.id)).toEqual([
    undefined,
    '0',
    '2',
    undefined,
  ]);
});

test('an added set copies the last one that is not a drop', () => {
  expect(nextSetValues([])).toEqual({ setType: 'working', weightKg: null, reps: null });
  expect(
    nextSetValues([
      set('1', 1, { weightKg: 80, reps: 6, setType: 'failure' }),
      set('2', 2, { weightKg: 60, setType: 'drop' }),
    ]),
  ).toEqual({ setType: 'failure', weightKg: 80, reps: 6 });
});

test('the last activity is the latest completed set, otherwise the start', () => {
  expect(lastActivity(5, [exercise([set('a')])])).toBe(5);
  expect(lastActivity(5, [exercise([set('a', 9), set('b', 7)]), exercise([])])).toBe(9);
});

describe('workoutTotals', () => {
  test('example A of calculations.md', () => {
    const sets = [
      set('1', 1, { setType: 'warmup', weightKg: 60, reps: 10 }),
      set('2', 2, { weightKg: 100, reps: 5 }),
      set('3', 3, { weightKg: 100, reps: 5 }),
      set('4', 4, { setType: 'drop', weightKg: 80, reps: 6 }),
      set('open'),
    ];
    expect(workoutTotals([exercise(sets)])).toEqual({ sets: 2, volumeKg: 1480 });
  });

  test('bodyweight exercises count as sets but have no volume', () => {
    const pullUps = exercise([set('1', 1, { weightKg: 10, reps: 8 })], { loadType: 'bodyweight' });
    expect(workoutTotals([pullUps])).toEqual({ sets: 1, volumeKg: null });
    const curls = exercise([set('2', 2, { weightKg: 10, reps: 10 })], { volumeFactor: 2 });
    expect(workoutTotals([pullUps, curls])).toEqual({ sets: 2, volumeKg: 200 });
  });
});
