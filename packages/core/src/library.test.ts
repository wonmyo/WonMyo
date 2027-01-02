import { describe, expect, test } from 'vitest';

import { displayName, searchLibrary, type LibraryExercise, type LibraryQuery } from './library';

const exercise = (values: Partial<LibraryExercise> & { id: string }): LibraryExercise => ({
  nameEn: null,
  nameKo: null,
  aliases: [],
  equipment: 'barbell',
  primaryMuscles: [],
  secondaryMuscles: [],
  lastDoneAt: null,
  ...values,
});

const library = [
  exercise({
    id: 'barbell-bench-press',
    nameEn: 'Barbell Bench Press',
    nameKo: '바벨 벤치프레스',
    aliases: ['bench', '벤치'],
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
  }),
  exercise({
    id: 'dumbbell-bench-press',
    nameEn: 'Dumbbell Bench Press',
    nameKo: '덤벨 벤치프레스',
    equipment: 'dumbbell',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
  }),
  exercise({
    id: 'pull-up',
    nameEn: 'Pull-Up',
    nameKo: '풀업',
    aliases: ['턱걸이'],
    equipment: 'bodyweight',
    primaryMuscles: ['lats'],
  }),
  exercise({
    id: 'cable-triceps-pushdown',
    nameEn: 'Cable Triceps Pushdown',
    nameKo: '케이블 푸시다운',
    equipment: 'cable',
    primaryMuscles: ['triceps'],
  }),
  exercise({ id: 'custom:1', nameKo: '링 푸시업', equipment: 'other', primaryMuscles: ['chest'] }),
];

const search = (query: Partial<LibraryQuery>, exercises = library) => {
  const result = searchLibrary(exercises, {
    text: '',
    muscles: [],
    equipment: [],
    language: 'en',
    ...query,
  });
  return {
    matches: result.matches.map(({ id }) => id),
    secondaryMatches: result.secondaryMatches.map(({ id }) => id),
  };
};

test('a name falls back to the other language', () => {
  expect(displayName({ nameEn: 'Dip', nameKo: '딥스' }, 'ko')).toBe('딥스');
  expect(displayName({ nameEn: 'Dip', nameKo: null }, 'ko')).toBe('Dip');
  expect(displayName({ nameEn: null, nameKo: '딥스' }, 'en')).toBe('딥스');
});

describe('text', () => {
  test.each([
    ['벤치 프레스', ['barbell-bench-press', 'dumbbell-bench-press']],
    ['pullup', ['pull-up']],
    ['PULL UP', ['pull-up']],
    ['턱걸이', ['pull-up']],
    ['press dumbbell', ['dumbbell-bench-press']],
    ['덤벨 bench', ['dumbbell-bench-press']],
    ['풀업'.normalize('NFD'), ['pull-up']],
    [' - ', library.map(({ id }) => id)],
    ['squat', []],
  ])('"%s"', (text, ids) => {
    expect(search({ text }).matches.sort()).toEqual([...ids].sort());
  });

  test('names and aliases that start with the text come first', () => {
    const dip = exercise({ id: 'dip', nameEn: 'A Bench Dip', lastDoneAt: 5 });
    expect(search({ text: 'bench' }, [dip, ...library]).matches).toEqual([
      'barbell-bench-press',
      'dip',
      'dumbbell-bench-press',
    ]);
  });
});

test('recently done exercises come first, then the alphabet of the language', () => {
  const done = library.map((item) =>
    item.id === 'pull-up'
      ? { ...item, lastDoneAt: 1 }
      : item.id === 'custom:1'
        ? { ...item, lastDoneAt: 2 }
        : item,
  );
  expect(search({}, done).matches).toEqual([
    'custom:1',
    'pull-up',
    'barbell-bench-press',
    'cable-triceps-pushdown',
    'dumbbell-bench-press',
  ]);
  expect(search({ language: 'ko' }).matches).toEqual([
    'dumbbell-bench-press',
    'custom:1',
    'barbell-bench-press',
    'cable-triceps-pushdown',
    'pull-up',
  ]);
});

describe('filters', () => {
  test('a muscle lists primary matches, then secondary ones', () => {
    expect(search({ muscles: ['triceps'] })).toEqual({
      matches: ['cable-triceps-pushdown'],
      secondaryMatches: ['barbell-bench-press', 'dumbbell-bench-press'],
    });
  });

  test('an exercise appears only once when several muscles are chosen', () => {
    expect(search({ muscles: ['triceps', 'chest'] }).secondaryMatches).toEqual([]);
  });

  test('values of one filter mean "or", the two filters "and"', () => {
    expect(search({ equipment: ['cable', 'bodyweight'] }).matches).toEqual([
      'cable-triceps-pushdown',
      'pull-up',
    ]);
    expect(search({ muscles: ['chest'], equipment: ['dumbbell', 'cable'] }).matches).toEqual([
      'dumbbell-bench-press',
    ]);
  });
});
