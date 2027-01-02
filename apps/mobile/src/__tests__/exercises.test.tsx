import { screen, userEvent } from '@testing-library/react-native';
import { exercises, sessionExercises, sets, workoutSessions } from '@wonmyo/db';
import { eq } from 'drizzle-orm';
import { useLocales, type Locale } from 'expo-localization';
import { renderRouter } from 'expo-router/testing-library';

import { db, prepareDatabase } from '@/db/database';
import { listExercises } from '@/repositories/exercises';

jest.mock('@/platform/rest-alert', () => jest.requireActual('@/testing/rest-alert'));
jest.mock('expo-localization', () => ({ useLocales: jest.fn() }));
jest.mock('@/db/database', () => jest.requireActual('@/testing/database'));

const DEC_28 = Date.UTC(2026, 11, 28, 22); // 29 December, 07:00 in Seoul
const times = { createdAt: 1, updatedAt: 1 };

function logWorkout(
  id: string,
  exerciseId: string,
  {
    set = {},
    ...session
  }: Partial<typeof workoutSessions.$inferInsert> & {
    set?: Partial<typeof sets.$inferInsert>;
  } = {},
) {
  db.insert(workoutSessions)
    .values({
      id,
      startedAt: DEC_28,
      endedAt: DEC_28 + 1,
      tzOffsetMin: 540,
      source: 'live',
      ...times,
      ...session,
    })
    .run();
  db.insert(sessionExercises)
    .values({ id, sessionId: id, exerciseId, position: 0, ...times })
    .run();
  db.insert(sets)
    .values({
      id,
      sessionExerciseId: id,
      position: 0,
      setType: 'working',
      reps: 5,
      isCompleted: true,
      ...times,
      ...set,
    })
    .run();
}

const openTab = async (languageCode = 'en') => {
  jest.mocked(useLocales).mockReturnValue([{ languageCode } as Locale]);
  await renderRouter('./src/app', { initialUrl: '/exercises' });
  await screen.findByLabelText(languageCode === 'ko' ? '종목 검색' : 'Search exercises');
};

beforeEach(async () => {
  await prepareDatabase();
  for (const table of [sets, sessionExercises, workoutSessions]) db.delete(table).run();
});

describe('screen', () => {
  test('finds an exercise by an alias and shows its muscles', async () => {
    await openTab('ko');
    await userEvent.type(screen.getByLabelText('종목 검색'), '턱걸이');
    expect(screen.getByText('풀업')).toBeTruthy();
    expect(screen.getAllByText('광배근').length).toBeGreaterThan(1);
    expect(screen.queryByText('바벨 벤치프레스')).toBeNull();
  });

  test('filters by muscle and equipment', async () => {
    await openTab();
    await userEvent.press(screen.getByRole('checkbox', { name: 'Triceps' }));
    await userEvent.press(screen.getByRole('checkbox', { name: 'Bodyweight' }));
    expect(screen.getByRole('checkbox', { name: 'Triceps', checked: true })).toBeTruthy();
    expect(screen.getByText('Diamond Push-Up')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Also trained by' })).toBeTruthy();
    expect(screen.queryByText('Cable Triceps Pushdown')).toBeNull();

    await userEvent.press(screen.getByRole('checkbox', { name: 'Bodyweight' }));
    expect(screen.getByText('Cable Triceps Pushdown')).toBeTruthy();
  });

  test('says so when nothing matches', async () => {
    await openTab();
    await userEvent.type(screen.getByLabelText('Search exercises'), 'xyz');
    expect(screen.getByText('No exercise found')).toBeTruthy();
  });

  test('shows the local day of the last workout', async () => {
    logWorkout('w1', 'seated-leg-curl');
    await openTab();
    expect(screen.getByText('Hamstrings · Last done Dec 29, 2026')).toBeTruthy();
  });
});

describe('listExercises', () => {
  const find = (id: string) => listExercises().find((exercise) => exercise.id === id);

  test('leaves out deprecated exercises', () => {
    const set = (isDeprecated: boolean) =>
      db.update(exercises).set({ isDeprecated }).where(eq(exercises.id, 'dip')).run();
    set(true);
    expect(find('dip')).toBeUndefined();
    set(false);
    expect(find('dip')).toMatchObject({
      primaryMuscles: ['chest', 'triceps'],
      secondaryMuscles: ['front-delts'],
      lastDoneAt: null,
    });
  });

  test('takes the latest workout with its own time zone', () => {
    logWorkout('w1', 'dip', { startedAt: 2000, tzOffsetMin: 60 });
    logWorkout('w2', 'dip', { startedAt: 1000, tzOffsetMin: 540 });
    expect(find('dip')).toMatchObject({ lastDoneAt: 2000, lastDoneTzOffsetMin: 60 });
  });

  test.each([
    ['in progress', { endedAt: null }, false],
    ['manual without a duration', { endedAt: null, source: 'manual' }, true],
    ['deleted', { deletedAt: 1 }, false],
    ['with an open set only', { set: { isCompleted: false } }, false],
    ['with a warm-up only', { set: { setType: 'warmup' } }, false],
    ['with a deleted set only', { set: { deletedAt: 1 } }, false],
  ] as const)('a workout %s counts or not', (_name, values, counts) => {
    logWorkout('w1', 'dip', values);
    expect(find('dip')?.lastDoneAt).toBe(counts ? DEC_28 : null);
  });
});
