import { expect, test } from 'vitest';

import { displayWeight, toKg } from './units';

test('a weight entered in lb is stored unrounded and shown as entered', () => {
  const stored = toKg(225, 'lb');
  expect(stored).toBeCloseTo(102.05828325, 8);
  expect(displayWeight(stored, 'lb')).toBe(225);
});

test('small plates are not rounded away', () => {
  expect(displayWeight(toKg(61.25, 'kg'), 'kg')).toBe(61.25);
});

test('every whole and half pound survives the round trip', () => {
  for (let lb = 0; lb <= 1000; lb += 0.5) {
    expect(displayWeight(toKg(lb, 'lb'), 'lb')).toBe(lb);
  }
});
