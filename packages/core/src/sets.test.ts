import { describe, expect, test } from 'vitest';

import { estimatedOneRepMax, setVolume, type ExerciseLoad, type LoggedSet } from './sets';

const barbell: ExerciseLoad = { loadType: 'external', volumeFactor: 1 };
const dumbbells: ExerciseLoad = { loadType: 'external', volumeFactor: 2 };
const pullUp: ExerciseLoad = { loadType: 'bodyweight', volumeFactor: 1 };

const set = (weightKg: number | null, reps: number, setType: LoggedSet['setType'] = 'working') => ({
  setType,
  weightKg,
  reps,
});

// The worked examples of docs/design/calculations.md §6.
describe('setVolume', () => {
  test.each([
    ['A: working set', set(100, 5), barbell, 500],
    ['A: drop', set(80, 6, 'drop'), barbell, 480],
    ['A: warm-up is not counted', set(60, 10, 'warmup'), barbell, null],
    ['B: two dumbbells', set(30, 10), dumbbells, 600],
    ['C: bodyweight with added weight', set(10, 8), pullUp, null],
    ['D: more than 12 reps', set(60, 13), barbell, 780],
  ])('%s', (_name, input, load, expected) => {
    expect(setVolume(input, load)).toBe(expected);
  });
});

describe('estimatedOneRepMax', () => {
  test.each([
    ['A: 100 kg x 5', set(100, 5), barbell, 116.67],
    ['B: per dumbbell', set(30, 10), dumbbells, 40],
    ['D: a single is the weight itself', set(100, 1), barbell, 100],
    ['D: 12 reps', set(60, 12), barbell, 84],
  ])('%s', (_name, input, load, expected) => {
    expect(estimatedOneRepMax(input, load)).toBeCloseTo(expected, 2);
  });

  test.each([
    ['A: warm-up', set(60, 10, 'warmup'), barbell],
    ['A: drop', set(80, 6, 'drop'), barbell],
    ['C: bodyweight', set(10, 8), pullUp],
    ['D: 13 reps', set(60, 13), barbell],
  ])('%s has no estimate', (_name, input, load) => {
    expect(estimatedOneRepMax(input, load)).toBeNull();
  });
});
