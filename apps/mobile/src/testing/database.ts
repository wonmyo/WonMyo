// Stands in for `@/db/database` in tests: a real SQLite database in memory with
// the built-in exercises.
import { applyLibrary } from '@wonmyo/db';
import { openTestDatabase } from '@wonmyo/db/testing';
import { exercises, libraryVersion, muscles } from '@wonmyo/exercises';

export const db = openTestDatabase();

export async function prepareDatabase(): Promise<void> {
  applyLibrary(db, { version: libraryVersion, muscles, exercises });
}
