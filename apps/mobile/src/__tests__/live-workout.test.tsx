import { act, screen, userEvent, within } from '@testing-library/react-native';
import { sessionExercises, sets, workoutSessions } from '@wonmyo/db';
import { useLocales, type Locale } from 'expo-localization';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { db, prepareDatabase } from '@/db/database';
import * as workouts from '@/repositories/workouts';

jest.mock('@/platform/rest-alert', () => jest.requireActual('@/testing/rest-alert'));
jest.mock('expo-localization', () => ({ useLocales: jest.fn() }));
jest.mock('@/db/database', () => jest.requireActual('@/testing/database'));
jest.mock('@/platform/new-id', () => {
  const { randomUUID } = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return { newId: () => randomUUID() };
});

const HOUR = 60 * 60 * 1000;
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

const openApp = async (locale: Partial<Locale> = { languageCode: 'en' }) => {
  jest.mocked(useLocales).mockReturnValue([locale as Locale]);
  await renderRouter('./src/app', { initialUrl: '/' });
};
const press = (name: string) => userEvent.press(screen.getByRole('button', { name }));
const field = (name: RegExp) => screen.getByLabelText(name);
const enter = async (name: RegExp, text: string) => {
  await userEvent.clear(field(name));
  await userEvent.type(field(name), text);
};

/** Chooses a button of the alert shown last. */
const answer = async (text: string) => {
  const button = alert.mock.lastCall?.[2]?.find((item) => item.text === text);
  if (!button) throw new Error(`No button "${text}"`);
  await act(async () => button.onPress?.());
};

const addExercise = async (name: string) => {
  await press('Add exercise');
  await userEvent.type(await screen.findByLabelText('Search exercises'), name);
  await userEvent.press(screen.getByRole('checkbox', { name }));
  await press('Add 1');
};

/** A finished workout with one bench press set of 60 kg x 9. */
const logLastTime = () => {
  const startedAt = Date.now() - 48 * HOUR;
  workouts.insertWorkout({ id: 'last', startedAt, tzOffsetMin: 0 });
  const set = { id: 'last', setType: 'working', weightKg: 60, reps: 9 } as const;
  const exerciseId = 'barbell-bench-press';
  workouts.appendExercises('last', [{ id: 'last', exerciseId, restSec: 120, set }], 1);
  workouts.completeSet('last', set, startedAt + 1);
  workouts.finishWorkout('last', startedAt + 2, startedAt + 2);
};

beforeEach(async () => {
  alert.mockClear();
  await prepareDatabase();
  for (const table of [sets, sessionExercises, workoutSessions]) db.delete(table).run();
});

test('a workout from start to summary', async () => {
  logLastTime();
  await openApp();
  await press('Start empty workout');
  expect(await screen.findByText('Add your first exercise.')).toBeTruthy();
  await addExercise('Barbell Bench Press');

  // Filled in from last time, so one tap is enough.
  expect(await screen.findByText('Last time: 60 kg × 9')).toBeTruthy();
  await press('Complete set');
  expect(screen.getByRole('button', { name: 'Set 1, 60 kg × 9, completed' })).toBeTruthy();

  await press('Add set, Barbell Bench Press');
  await press('More: Weight');
  await press('More: Reps');
  await press('Complete set');
  await press('Add set, Barbell Bench Press');
  await press('Finish');
  expect(alert.mock.lastCall?.[1]).toBe('1 set is still open and will be removed.');
  await answer('Finish');

  expect(await screen.findByRole('header', { name: 'Workout saved' })).toBeTruthy();
  expect(screen.getByLabelText('Sets: 2')).toBeTruthy();
  expect(screen.getByLabelText('Volume: 1,165 kg')).toBeTruthy(); // 60 x 9 + 62.5 x 10
  expect(screen.getByLabelText('Set 2, 62.5 kg × 10')).toBeTruthy();

  await press('Done');
  expect(await screen.findByRole('button', { name: 'Start empty workout' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Resume: Workout' })).toBeNull();
});

test('values are checked before a set is completed, and saved as they change', async () => {
  await openApp();
  await press('Start empty workout');
  await addExercise('Barbell Bench Press');
  expect(await screen.findByText('First time')).toBeTruthy();

  await press('Complete set');
  expect(screen.getByText('Enter a weight from 0 to 1000 kg.')).toBeTruthy();
  expect(screen.getByText('Enter a whole number from 1 to 999.')).toBeTruthy();

  await enter(/^Weight/, '62,5');
  await enter(/^Reps/, '8');
  const saved = () => workouts.readActiveWorkout()?.exercises[0]?.sets[0];
  expect(saved()).toMatchObject({ weightKg: 62.5, reps: 8, isCompleted: false });
  await enter(/^Reps/, '8.5');
  await press('Complete set');
  expect(saved()).toMatchObject({ isCompleted: false });
  await enter(/^Reps/, '8');
  await press('Complete set');
  expect(saved()).toMatchObject({ weightKg: 62.5, reps: 8, isCompleted: true });
});

test('a set that cannot be saved stays open and can be tried again', async () => {
  logLastTime();
  await openApp();
  await press('Start empty workout');
  await addExercise('Barbell Bench Press');

  const failure = jest.spyOn(db, 'transaction').mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  await press('Complete set');
  expect(screen.getByText('This could not be saved.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Complete set' })).toBeTruthy();
  failure.mockRestore();
  await press('Try again');
  expect(screen.getByRole('button', { name: 'Set 1, 60 kg × 9, completed' })).toBeTruthy();
});

test('the set menu changes the type, adds a drop set and deletes with undo', async () => {
  logLastTime();
  await openApp();
  await press('Start empty workout');
  await addExercise('Barbell Bench Press');

  await press('Set 1, options');
  expect(screen.getByRole('button', { name: 'Working set', selected: true })).toBeTruthy();
  await press('Warm-up');
  await press('Complete set');
  await press('Warm-up, options');
  await press('Add drop set');
  expect(screen.getByRole('button', { name: 'Drop set, options' })).toBeTruthy();
  await press('Complete set');

  await press('Drop set, options');
  await press('Delete set');
  expect(screen.queryByRole('button', { name: /^Drop set/ })).toBeNull();
  await press('Undo');
  expect(screen.getByRole('button', { name: 'Drop set, 60 kg × 9, completed' })).toBeTruthy();
  // A set added now copies the warm-up, not the drop.
  await press('Add set, Barbell Bench Press');
  expect(screen.getByRole('button', { name: 'Complete set' })).toBeTruthy();
});

test('a completed set can be changed and opened again', async () => {
  logLastTime();
  await openApp();
  await press('Start empty workout');
  await addExercise('Barbell Bench Press');
  await press('Complete set');
  await press('Set 1, 60 kg × 9, completed');
  await press('Less: Reps');
  const saved = () => workouts.readActiveWorkout()?.exercises[0]?.sets[0];
  expect(saved()).toMatchObject({ reps: 8, isCompleted: true });
  await press('Undo complete');
  expect(saved()).toMatchObject({ reps: 8, isCompleted: false });
});

test('a minimised workout stays one tap away and blocks a second one', async () => {
  await openApp();
  await press('Start empty workout');
  await press('Minimise workout');
  await press('Start empty workout');
  expect(alert.mock.lastCall?.[0]).toBe('A workout is already in progress');
  // Every tab has the bar.
  await userEvent.press(screen.getAllByRole('button', { name: 'Resume: Workout' })[0]!);
  expect(await screen.findByText('Add your first exercise.')).toBeTruthy();

  // Nothing is done yet, so finishing offers only to discard.
  await press('Finish');
  await answer('Discard workout');
  await answer('Discard workout');
  expect(await screen.findByRole('button', { name: 'Start empty workout' })).toBeTruthy();
  expect(workouts.readActiveWorkout()).toBeNull();
});

describe('after a restart', () => {
  const startedEarlier = (hours: number) => {
    const startedAt = Date.now() - (hours + 1) * HOUR;
    workouts.insertWorkout({ id: 'w', startedAt, tzOffsetMin: 0 });
    const set = { id: 'w', setType: 'working', weightKg: 60, reps: 9 } as const;
    workouts.appendExercises('w', [{ id: 'w', exerciseId: 'dip', restSec: 120, set }], startedAt);
    workouts.completeSet('w', set, startedAt + HOUR);
    return startedAt;
  };

  test('a recent workout opens again', async () => {
    startedEarlier(3);
    await openApp();
    expect(await screen.findByRole('header', { name: 'Dip' })).toBeTruthy();
    expect(alert).not.toHaveBeenCalled();
  });

  test('a forgotten one can be finished at its last set', async () => {
    const startedAt = startedEarlier(10);
    await openApp();
    expect(alert.mock.lastCall?.[0]).toBe('Is this workout still going on?');
    await answer('Finish at the last set');
    expect(await screen.findByLabelText('Duration: 1 h 0 min')).toBeTruthy();
    expect(workouts.readWorkout('w')).toMatchObject({ endedAt: startedAt + HOUR });
  });
});

test('pounds are used where the phone uses them, and stored as kilograms', async () => {
  await openApp({ languageCode: 'en', measurementSystem: 'us' });
  await press('Start empty workout');
  await addExercise('Barbell Bench Press');
  await enter(/^Weight/, '225');
  await press('More: Weight');
  await enter(/^Reps/, '5');
  await press('Complete set');
  expect(screen.getByRole('button', { name: 'Set 1, 230 lb × 5, completed' })).toBeTruthy();
  expect(workouts.readActiveWorkout()?.exercises[0]?.sets[0]?.weightKg).toBeCloseTo(104.326, 3);
});

test('bodyweight exercises need no weight', async () => {
  await openApp({ languageCode: 'ko' });
  await userEvent.press(screen.getByRole('button', { name: '빈 운동 시작' }));
  await userEvent.press(await screen.findByRole('button', { name: '종목 추가' }));
  await userEvent.type(await screen.findByLabelText('종목 검색'), '턱걸이');
  await userEvent.press(screen.getByRole('checkbox', { name: '풀업' }));
  await userEvent.press(screen.getByRole('button', { name: '1개 추가' }));
  await userEvent.type(await screen.findByLabelText(/^횟수,/), '8');
  await userEvent.press(screen.getByRole('button', { name: '세트 완료' }));
  const done = screen.getByRole('button', { name: '1세트, 8회, 완료' });
  expect(within(done).getByText('✓ 완료')).toBeTruthy();
});
