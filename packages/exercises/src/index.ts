import type { ExerciseEntry } from '@wonmyo/core';

import { data } from './data';
import { muscles } from './muscles';

export * from './muscles';

/** All built-in exercises. The tests check every file against the schema. */
export const exercises = data as ExerciseEntry[];

/**
 * Changes whenever a muscle or an exercise changes, so nobody has to remember
 * to raise a number. Fits into SQLite's `user_version`.
 */
export const libraryVersion = fingerprint(JSON.stringify([muscles, exercises]));

/** FNV-1a, shortened to 31 bits. Never 0, which means "nothing applied yet". */
function fingerprint(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return hash >>> 1 || 1;
}
