import { applyLibrary, migrations } from '@wonmyo/db';
import { exercises, libraryVersion, muscles } from '@wonmyo/exercises';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

const sqlite = openDatabaseSync('wonmyo.db');

export const db = drizzle(sqlite);

/**
 * Brings the tables and the built-in exercises up to date. Must finish before any screen reads data. If a
 * step fails, the previous state is kept. Everything that can fail on a
 * damaged file belongs here, where the error screen can show it.
 */
export async function prepareDatabase(): Promise<void> {
  sqlite.execSync('PRAGMA journal_mode = WAL');
  // A migration may have to rebuild a table, which SQLite allows only while
  // foreign keys are not checked.
  sqlite.execSync('PRAGMA foreign_keys = OFF');
  await migrate(db, migrations);
  sqlite.execSync('PRAGMA foreign_keys = ON');
  applyLibrary(db, { version: libraryVersion, muscles, exercises });
}
