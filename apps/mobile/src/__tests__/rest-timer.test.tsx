import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { exercisePreferences, sessionExercises, sets, workoutSessions } from '@wonmyo/db';
import { useLocales, type Locale } from 'expo-localization';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { db, prepareDatabase } from '@/db/database';
import { storage } from '@/platform/storage';
import * as workouts from '@/repositories/workouts';
import { restTimer, setRestTimer } from '@/state/rest-timer';
import { fake } from '@/testing/rest-alert';

jest.mock('expo-localization', () => ({ useLocales: jest.fn() }));
jest.mock('@/db/database', () => jest.requireActual('@/testing/database'));
jest.mock('@/platform/rest-alert', () => jest.requireActual('@/testing/rest-alert'));
jest.mock('@/platform/new-id', () => {
  const { randomUUID } = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return { newId: () => randomUUID() };
});

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

const press = (name: string) => userEvent.press(screen.getByRole('button', { name }));
const answer = async (text: string) => {
  const button = alert.mock.lastCall?.[2]?.find((item) => item.text === text);
  if (!button) throw new Error(`No button "${text}"`);
  await act(async () => button.onPress?.());
};
const secondsLeft = () => Math.round(((restTimer()?.endsAt ?? 0) - Date.now()) / 1000);

/** A workout with two open bench press sets, as if started a minute ago. */
const startWorkout = (restSec = 120) => {
  const startedAt = Date.now() - 60_000;
  workouts.insertWorkout({ id: 'w', startedAt, tzOffsetMin: 0 });
  const set = { id: 'a', setType: 'working', weightKg: 60, reps: 9 } as const;
  const exerciseId = 'barbell-bench-press';
  workouts.appendExercises('w', [{ id: 'e', exerciseId, restSec, set }], startedAt);
  workouts.insertSet('e', { ...set, id: 'b' }, null, startedAt);
};

/** Opens the app, which goes straight to the workout in progress. */
const openApp = async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await screen.findByRole('header', { name: 'Barbell Bench Press' });
};

beforeEach(async () => {
  jest.mocked(useLocales).mockReturnValue([{ languageCode: 'en' } as Locale]);
  alert.mockClear();
  storage.clearAll();
  Object.assign(fake, {
    permission: 'granted',
    answer: 'granted',
    scheduled: null,
    vibrations: 0,
  });
  await prepareDatabase();
  for (const table of [sets, sessionExercises, workoutSessions, exercisePreferences]) {
    db.delete(table).run();
  }
});

test('completing a set starts the rest and its alert, and a later set replaces both', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  expect(screen.getByText(/^Rest (2:00|1:59)$/)).toBeTruthy();
  await waitFor(() => expect(fake.scheduled?.at).toBe(restTimer()?.endsAt));
  expect(fake.scheduled).toMatchObject({
    title: 'Rest over',
    body: 'Next: Barbell Bench Press, Set 2',
  });

  await press('Complete set');
  expect(restTimer()?.setId).toBe('b');
  await waitFor(() => expect(fake.scheduled?.at).toBe(restTimer()?.endsAt));
  expect(fake.scheduled?.body).toBe('Back to your workout');
});

test('the rest can be changed and skipped, also after it is over', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  await press('Rest 15 seconds more');
  expect(secondsLeft()).toBe(135);
  await waitFor(() => expect(fake.scheduled?.at).toBe(restTimer()?.endsAt));
  await press('Rest 15 seconds less');
  await press('Rest 15 seconds less');
  expect(secondsLeft()).toBe(105);
  await press('Skip');
  expect(screen.queryByText(/^Rest \d/)).toBeNull();
  expect(fake.scheduled).toBeNull();
});

test('the end is felt in the open app, and then the time counts upwards', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  const now = Date.now();
  await act(async () => setRestTimer({ setId: 'a', startedAt: now, endsAt: now + 300 }));
  expect(await screen.findByText('Rest over +0:00')).toBeTruthy();
  await waitFor(() => expect(fake.vibrations).toBe(1));
  expect(await screen.findByText('Rest over +0:01', {}, { timeout: 2000 })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Rest 15 seconds less' })).toBeNull();
  await press('Close');
  expect(restTimer()).toBeNull();
});

test('there is no rest before a drop set, and undoing a set ends its rest', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  await press('Set 1, 60 kg × 9, completed');
  await press('Undo complete');
  expect(restTimer()).toBeNull();

  await press('Complete set');
  expect(restTimer()).not.toBeNull();
  await press('Set 1, options');
  await press('Add drop set');
  expect(restTimer()).toBeNull();
  await press('Complete set');
  expect(restTimer()).not.toBeNull();
});

test('finishing ends the rest', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  await press('Finish');
  await answer('Finish');
  expect(await screen.findByRole('header', { name: 'Workout saved' })).toBeTruthy();
  expect(restTimer()).toBeNull();
  expect(fake.scheduled).toBeNull();
});

test('the rest time can be changed for this workout or for good', async () => {
  startWorkout();
  await openApp();
  await press('Barbell Bench Press, options');
  await press('Rest time: 2:00');
  await press('More: Rest time');
  await press('Save');
  expect(workouts.readActiveWorkout()?.exercises[0]?.restSec).toBe(135);
  expect(workouts.readDefaultRestSec('barbell-bench-press')).toBeNull();
  await press('Complete set');
  expect(secondsLeft()).toBe(135);

  await press('Barbell Bench Press, options');
  await press('Rest time: 2:15');
  await press('More: Rest time');
  await userEvent.press(screen.getByRole('checkbox', { name: 'Always use for this exercise' }));
  await press('Save');
  expect(workouts.readDefaultRestSec('barbell-bench-press')).toBe(150);

  // An exercise added from now on starts with it.
  await press('Add exercise');
  await userEvent.type(await screen.findByLabelText('Search exercises'), 'Barbell Bench Press');
  await userEvent.press(screen.getByRole('checkbox', { name: 'Barbell Bench Press' }));
  await press('Add 1');
  expect(workouts.readActiveWorkout()?.exercises[1]?.restSec).toBe(150);
});

test('a rest time of 0 turns the timer off', async () => {
  startWorkout(15);
  await openApp();
  await press('Barbell Bench Press, options');
  await press('Rest time: 0:15');
  await press('Less: Rest time');
  expect(screen.getByText('Off')).toBeTruthy();
  await press('Save');
  await press('Complete set');
  expect(restTimer()).toBeNull();
});

describe('permission', () => {
  test('is explained at the first rest and then asked for', async () => {
    fake.permission = 'undetermined';
    startWorkout();
    await openApp();
    expect(alert).not.toHaveBeenCalled();
    await press('Complete set');
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    expect(fake.scheduled).toBeNull();
    await answer('Continue');
    await waitFor(() => expect(fake.scheduled?.at).toBe(restTimer()?.endsAt));
    expect(screen.queryByText(/^Rest alerts are off/)).toBeNull();
  });

  test('is not asked for twice, and the timer works without it', async () => {
    fake.permission = 'undetermined';
    fake.answer = 'denied';
    startWorkout();
    await openApp();
    await press('Complete set');
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    await answer('Not now');
    expect(await screen.findByText(/^Rest alerts are off/)).toBeTruthy();
    await press('Complete set');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/^Rest (2:00|1:59)$/)).toBeTruthy();
    await press('Turn on');
    expect(screen.getByText(/^Rest alerts are off/)).toBeTruthy();
    expect(fake.scheduled).toBeNull();
  });

  test('late alerts on Android are mentioned', async () => {
    fake.permission = 'inexact';
    startWorkout();
    await openApp();
    expect(await screen.findByText(/^Rest alerts may come late/)).toBeTruthy();
    await press('Turn on');
    await waitFor(() => expect(screen.queryByText(/^Rest alerts may come late/)).toBeNull());
  });
});

describe('after a restart', () => {
  test('a running rest goes on', async () => {
    startWorkout();
    const startedAt = Date.now() - 30_000;
    setRestTimer({ setId: 'a', startedAt, endsAt: startedAt + 90_000 });
    await openApp();
    expect(screen.getByText(/^Rest (1:00|0:59)$/)).toBeTruthy();
    await waitFor(() => expect(fake.scheduled?.at).toBe(startedAt + 90_000));
  });

  test('one that is over is gone', async () => {
    startWorkout();
    setRestTimer({ setId: 'a', startedAt: 1, endsAt: 90_001 });
    await openApp();
    expect(screen.queryByText(/^Rest/)).toBeNull();
    expect(restTimer()).toBeNull();
  });
});

test('the alert leads back to the workout from anywhere', async () => {
  startWorkout();
  await openApp();
  await press('Complete set');
  await press('Add exercise');
  expect(screen.getByText(/^Rest \d/)).toBeTruthy();
  await act(async () => fake.tap());
  expect(screen.getByRole('button', { name: 'Finish' })).toBeTruthy();

  await press('Minimise workout');
  expect(screen.getAllByText(/^Rest \d/).length).toBeGreaterThan(0);
  await act(async () => fake.tap());
  expect(await screen.findByRole('button', { name: 'Finish' })).toBeTruthy();
  await act(async () => fake.tap());
  await press('Minimise workout');
  expect(screen.queryByRole('button', { name: 'Finish' })).toBeNull();
});
