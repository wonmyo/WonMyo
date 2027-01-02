import { expect, test } from 'vitest';

import { toUuidV7 } from './id';

const RANDOM = '9f1c2b3a-4d5e-4f60-8a7b-0123456789ab';

test('the example of RFC 9562', () => {
  expect(toUuidV7('919108f7-52d1-4cc3-98c4-dc0c0c07398f', 0x017f22e279b0)).toBe(
    '017f22e2-79b0-7cc3-98c4-dc0c0c07398f',
  );
});

test('later IDs sort after earlier ones', () => {
  const times = [0, 1, 999, 1_767_225_600_000, 1_798_761_600_000];
  const ids = times.map((time) => toUuidV7(RANDOM, time));
  expect([...ids].sort()).toEqual(ids);
});
