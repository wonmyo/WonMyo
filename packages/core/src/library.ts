import type { Equipment } from './enums';

// Search and filters of docs/design/exercise-library.md §9.

export type Language = 'en' | 'ko';

interface Names {
  nameEn: string | null;
  nameKo: string | null;
}

/** What the exercise list needs to know about an exercise. */
export interface LibraryExercise extends Names {
  id: string;
  aliases: readonly string[];
  equipment: Equipment;
  primaryMuscles: readonly string[];
  secondaryMuscles: readonly string[];
  /** Start of the last workout with this exercise, null if never done. */
  lastDoneAt: number | null;
}

export interface LibraryQuery {
  text: string;
  /** Empty means all. */
  muscles: readonly string[];
  /** Empty means all. */
  equipment: readonly Equipment[];
  language: Language;
}

export interface LibraryResult<T> {
  matches: T[];
  /** Exercises that train a chosen muscle only as a secondary one. */
  secondaryMatches: T[];
}

/** The name in the app language, otherwise the one in the other language. */
export function displayName({ nameEn, nameKo }: Names, language: Language): string {
  return (language === 'ko' ? (nameKo ?? nameEn) : (nameEn ?? nameKo)) ?? '';
}

export function searchLibrary<T extends LibraryExercise>(
  exercises: readonly T[],
  { text, muscles, equipment, language }: LibraryQuery,
): LibraryResult<T> {
  const start = normalise(text);
  const words = text.split(/\s+/).map(normalise).filter(Boolean);

  const found = exercises
    .filter((exercise) => equipment.length === 0 || equipment.includes(exercise.equipment))
    .map((exercise) => ({
      exercise,
      name: displayName(exercise, language),
      terms: [exercise.nameEn ?? '', exercise.nameKo ?? '', ...exercise.aliases].map(normalise),
    }))
    .filter(({ terms }) => words.every((word) => terms.some((term) => term.includes(word))))
    .map((item) => ({ ...item, startsWith: item.terms.some((term) => term.startsWith(start)) }))
    .sort(
      (a, b) =>
        Number(b.startsWith) - Number(a.startsWith) ||
        (b.exercise.lastDoneAt ?? 0) - (a.exercise.lastDoneAt ?? 0) ||
        a.name.localeCompare(b.name, language),
    )
    .map(({ exercise }) => exercise);

  if (muscles.length === 0) return { matches: found, secondaryMatches: [] };

  const trains = (used: readonly string[]) => used.some((muscle) => muscles.includes(muscle));
  return {
    matches: found.filter((exercise) => trains(exercise.primaryMuscles)),
    secondaryMatches: found.filter(
      (exercise) => !trains(exercise.primaryMuscles) && trains(exercise.secondaryMuscles),
    ),
  };
}

function normalise(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[\s-]/g, '');
}
