import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { migrations } from './migrations';

/** An empty database in memory with all tables, for tests. */
export function openTestDatabase() {
  const db = drizzle(new Database(':memory:'));
  for (const migration of Object.values(migrations.migrations)) db.$client.exec(migration);
  db.$client.pragma('foreign_keys = ON');
  return db;
}
