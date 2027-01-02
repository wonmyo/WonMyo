import { describe, expect, test } from 'vitest';

import type { SetType } from './enums';
import { adjustRest, DEFAULT_REST_SEC, restAfterSet, restLeftMs } from './rest';

const set = (id: string, isCompleted: boolean, setType: SetType = 'working') => ({
  id,
  setType,
  weightKg: 60,
  reps: 10,
  isCompleted,
  completedAt: isCompleted ? 1000 : null,
});

describe('restAfterSet', () => {
  test('runs for the rest time of the exercise', () => {
    const exercise = { restSec: 90, sets: [set('a', true), set('b', false)] };
    expect(restAfterSet(exercise, 'a', 1000)).toEqual({
      setId: 'a',
      startedAt: 1000,
      endsAt: 91_000,
    });
  });

  test('uses the general default if the exercise has none', () => {
    const rest = restAfterSet({ restSec: null, sets: [set('a', true)] }, 'a', 0);
    expect(rest?.endsAt).toBe(DEFAULT_REST_SEC * 1000);
  });

  test('0 turns it off', () => {
    expect(restAfterSet({ restSec: 0, sets: [set('a', true)] }, 'a', 0)).toBeNull();
  });

  test('waits for the last drop', () => {
    const sets = [set('a', true), set('b', false, 'drop'), set('c', false)];
    expect(restAfterSet({ restSec: 90, sets }, 'a', 0)).toBeNull();
    sets[1] = set('b', true, 'drop');
    expect(restAfterSet({ restSec: 90, sets }, 'b', 0)?.setId).toBe('b');
  });

  test('looks only at the sets that follow', () => {
    const sets = [set('a', true), set('b', false, 'drop'), set('c', true)];
    expect(restAfterSet({ restSec: 90, sets }, 'c', 0)?.setId).toBe('c');
  });
});

describe('a running rest', () => {
  const timer = { setId: 'a', startedAt: 10_000, endsAt: 100_000 };

  test('counts down and goes on below zero', () => {
    expect(restLeftMs(timer, 40_000)).toBe(60_000);
    expect(restLeftMs(timer, 103_000)).toBe(-3000);
  });

  test('is never longer than the whole rest when the clock is set back', () => {
    expect(restLeftMs(timer, -3_600_000)).toBe(90_000);
  });

  test('can be made longer and shorter', () => {
    expect(adjustRest(timer, 15, 40_000).endsAt).toBe(115_000);
    expect(adjustRest(timer, -15, 40_000).endsAt).toBe(85_000);
  });

  test('ends now if less is left than is taken away', () => {
    expect(adjustRest(timer, -15, 95_000).endsAt).toBe(95_000);
  });

  test('starts again from now if it was over', () => {
    expect(adjustRest(timer, 15, 130_000).endsAt).toBe(145_000);
  });
});
