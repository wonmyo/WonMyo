import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { ExerciseEntry } from '@wonmyo/core';
import { describe, expect, test } from 'vitest';

import { muscles } from './muscles';

// The checks of docs/design/exercise-library.md §10. The checks against
// released slugs follow with the first release.

const dataDir = new URL('../data/', import.meta.url);
const files = readdirSync(dataDir).filter((file) => file.endsWith('.json'));
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, dataDir), 'utf8'));
const muscleIds = new Set<string>(muscles.map((muscle) => muscle.id));

test('there are 19 muscles with unique slugs', () => {
  expect(muscleIds.size).toBe(19);
});

describe.each(files)('%s', (file) => {
  const entry = ExerciseEntry.parse(read(file));

  test('has the same name as its id', () => {
    expect(entry.id).toBe(basename(file, '.json'));
  });

  test('uses only known muscles', () => {
    const used = [...entry.primary_muscles, ...entry.secondary_muscles];
    expect(used.filter((id) => !muscleIds.has(id))).toEqual([]);
  });
});

test.each(['name_en', 'name_ko'] as const)('no %s is used twice', (field) => {
  const names = files.map((file) => ExerciseEntry.parse(read(file))[field]);
  expect(new Set(names).size).toBe(names.length);
});
