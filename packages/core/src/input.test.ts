import { describe, expect, test } from 'vitest';

import {
  isCompleteReps,
  isCompleteWeight,
  isValidReps,
  isValidWeight,
  parseNumber,
  stepValue,
} from './input';

test.each([
  ['60', 60],
  ['62.5', 62.5],
  ['62,5', 62.5],
  [' 7 ', 7],
  ['60.', 60],
  ['.5', 0.5],
  ['', null],
  ['  ', null],
  ['.', 'invalid'],
  ['-5', 'invalid'],
  ['1e3', 'invalid'],
  ['6 0', 'invalid'],
  ['1.000,5', 'invalid'],
  ['60kg', 'invalid'],
])('parseNumber("%s")', (text, expected) => {
  expect(parseNumber(text)).toBe(expected);
});

describe('limits', () => {
  test.each([
    [0, true],
    [1000, true],
    [1000.5, false],
    [null, true],
    ['invalid', false],
  ] as const)('weight %s', (value, expected) => {
    expect(isValidWeight(value)).toBe(expected);
  });

  test.each([
    [1, true],
    [999, true],
    [0, false],
    [1000, false],
    [8.5, false],
    [null, true],
    ['invalid', false],
  ] as const)('reps %s', (value, expected) => {
    expect(isValidReps(value)).toBe(expected);
  });

  test('only bodyweight exercises can be completed without a weight', () => {
    expect(isCompleteWeight(null, 'bodyweight')).toBe(true);
    expect(isCompleteWeight(null, 'external')).toBe(false);
    expect(isCompleteWeight(null, 'assisted')).toBe(false);
    expect(isCompleteWeight(0, 'external')).toBe(true);
    expect(isCompleteWeight('invalid', 'bodyweight')).toBe(false);
  });

  test('a set needs reps to be completed', () => {
    expect(isCompleteReps(null)).toBe(false);
    expect(isCompleteReps(1)).toBe(true);
  });
});

test.each([
  [60, 2.5, 62.5],
  [61.3, 2.5, 63.8],
  [null, 2.5, 2.5],
  ['invalid', 2.5, 2.5],
  [1, -2.5, 0],
  [999, 2.5, 1000],
] as const)('a step from %s by %s', (value, step, expected) => {
  expect(stepValue(value, step, 0, 1000)).toBe(expected);
});
