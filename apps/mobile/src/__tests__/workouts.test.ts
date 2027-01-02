import { sessionExercises, sets, workoutSessions } from '@wonmyo/db';

import { db, prepareDatabase } from '@/db/database';
import * as workouts from '@/repositories/workouts';

jest.mock('@/db/database', () => jest.requireActual('@/testing/database'));

const open = (id: string) => ({ id, setType: 'working', weightKg: 60, reps: 10 }) as const;
const SQUAT = 'barbell-back-squat';
const BENCH = 'barbell-bench-press';

/** Starts a workout at `startedAt` with one open set per exercise: `w1-0`, `w1-1`, ... */
function start(id: string, startedAt: number, exerciseIds: string[] = [BENCH]) {
  workouts.insertWorkout({ id, startedAt, tzOffsetMin: 540 });
  workouts.appendExercises(
    id,
    exerciseIds.map((exerciseId, index) => ({
      id: `${id}-${index}`,
      exerciseId,
      restSec: 120,
      set: open(`${id}-${index}`),
    })),
    startedAt,
  );
}

const active = () => {
  const workout = workouts.readActiveWorkout();
  if (!workout) throw new Error('No workout in progress');
  return workout;
};
const setIds = (index = 0) => active().exercises[index]?.sets.map(({ id }) => id);

beforeEach(async () => {
  await prepareDatabase();
  for (const table of [sets, sessionExercises, workoutSessions]) db.delete(table).run();
});

test('there is at most one workout in progress', () => {
  start('w1', 1000);
  expect(() => start('w2', 2000)).toThrow('already in progress');
  expect(active()).toMatchObject({ id: 'w1', startedAt: 1000, routineName: null });
});

test('completing a set twice has no further effect', () => {
  start('w1', 1000);
  workouts.completeSet('w1-0', { weightKg: 62.5, reps: 8 }, 2000);
  workouts.completeSet('w1-0', { weightKg: 70, reps: 1 }, 3000);
  expect(active().exercises[0]?.sets).toEqual([
    {
      id: 'w1-0',
      setType: 'working',
      weightKg: 62.5,
      reps: 8,
      isCompleted: true,
      completedAt: 2000,
    },
  ]);
  workouts.reopenSet('w1-0', 4000);
  expect(active().exercises[0]?.sets[0]).toMatchObject({ isCompleted: false, completedAt: null });
});

test('sets are added after a given set or at the end, and a deleted one returns to its place', () => {
  start('w1', 1000);
  workouts.insertSet('w1-0', open('b'), null, 2000);
  workouts.insertSet('w1-0', open('drop'), 'w1-0', 2000);
  expect(setIds()).toEqual(['w1-0', 'drop', 'b']);

  workouts.setSetDeleted('drop', 3000, 3000);
  workouts.insertSet('w1-0', open('c'), 'w1-0', 4000);
  expect(setIds()).toEqual(['w1-0', 'c', 'b']);
  workouts.setSetDeleted('drop', null, 5000);
  expect(setIds()).toEqual(['w1-0', 'c', 'drop', 'b']);
});

test('undoing the deletion of an exercise does not bring back sets deleted before', () => {
  start('w1', 1000, [BENCH, SQUAT]);
  workouts.insertSet('w1-0', open('b'), null, 2000);
  workouts.setSetDeleted('b', 3000, 3000);
  workouts.deleteExercise('w1-0', 4000);
  expect(active().exercises.map(({ id }) => id)).toEqual(['w1-1']);
  workouts.restoreExercise('w1-0', 4000, 5000);
  expect(active().exercises.map(({ id }) => id)).toEqual(['w1-0', 'w1-1']);
  expect(setIds()).toEqual(['w1-0']);
});

test('exercises move one place and stop at the ends', () => {
  start('w1', 1000, [BENCH, SQUAT, 'dip']);
  const order = () => active().exercises.map(({ exerciseId }) => exerciseId);
  workouts.moveExercise('w1', 'w1-2', -1, 2000);
  expect(order()).toEqual([BENCH, 'dip', SQUAT]);
  workouts.deleteExercise('w1-2', 3000);
  workouts.moveExercise('w1', 'w1-1', -1, 4000);
  expect(order()).toEqual([SQUAT, BENCH]);
  workouts.moveExercise('w1', 'w1-1', -1, 5000);
  expect(order()).toEqual([SQUAT, BENCH]);
});

describe('finishing', () => {
  test('removes open sets and exercises without a completed set', () => {
    start('w1', 1000, [BENCH, SQUAT]);
    workouts.insertSet('w1-0', open('b'), null, 2000);
    workouts.completeSet('w1-0', { weightKg: 60, reps: 10 }, 3000);
    workouts.finishWorkout('w1', 61_000, 61_000);

    expect(workouts.readActiveWorkout()).toBeNull();
    const saved = workouts.readWorkout('w1');
    expect(saved).toMatchObject({ endedAt: 61_000, durationSec: 60 });
    expect(saved?.exercises.map(({ id, sets }) => [id, sets.map((set) => set.id)])).toEqual([
      ['w1-0', ['w1-0']],
    ]);
  });

  test('needs a completed set, and changes nothing without one', () => {
    start('w1', 1000);
    expect(() => workouts.finishWorkout('w1', 2000, 2000)).toThrow();
    expect(setIds()).toEqual(['w1-0']);
  });

  test('never ends before the start', () => {
    start('w1', 5000);
    workouts.completeSet('w1-0', { weightKg: 60, reps: 10 }, 4000);
    workouts.finishWorkout('w1', 4000, 4000);
    expect(workouts.readWorkout('w1')).toMatchObject({ endedAt: 5000, durationSec: 0 });
  });
});

test('a discarded workout is gone with everything in it', () => {
  start('w1', 1000);
  workouts.deleteWorkout('w1', 2000);
  expect(workouts.readActiveWorkout()).toBeNull();
  expect(workouts.readWorkout('w1')).toBeNull();
  for (const table of [sets, sessionExercises, workoutSessions]) {
    expect(db.select().from(table).all()).toMatchObject([{ deletedAt: 2000 }]);
  }
});

describe('last time', () => {
  const log = (id: string, startedAt: number, weightKg: number) => {
    start(id, startedAt);
    workouts.completeSet(`${id}-0`, { weightKg, reps: 5 }, startedAt + 1);
    workouts.finishWorkout(id, startedAt + 2, startedAt + 2);
  };
  const weights = (before: number) =>
    workouts.readLastSets(BENCH, before).map(({ weightKg }) => weightKg);

  test('is the latest finished workout before the given time', () => {
    log('w1', 1000, 50);
    log('w3', 3000, 70);
    log('w2', 2000, 60);
    start('w4', 4000);
    workouts.completeSet('w4-0', { weightKg: 80, reps: 5 }, 4001);
    expect(weights(4000)).toEqual([70]);
    expect(weights(3000)).toEqual([60]);
    expect(weights(1000)).toEqual([]);
    expect(workouts.readLastSets(SQUAT, 9000)).toEqual([]);
  });

  test('skips a workout with a warm-up only, but includes warm-ups of the right one', () => {
    log('w1', 1000, 50);
    start('w2', 2000);
    workouts.updateSet('w2-0', { setType: 'warmup' }, 2000);
    workouts.completeSet('w2-0', { weightKg: 20, reps: 10 }, 2001);
    workouts.finishWorkout('w2', 2002, 2002);
    expect(weights(9000)).toEqual([50]);

    workouts.insertSet('w2-0', open('work'), null, 2003);
    workouts.completeSet('work', { weightKg: 55, reps: 5 }, 2004);
    expect(weights(9000)).toEqual([20, 55]);
  });
});
