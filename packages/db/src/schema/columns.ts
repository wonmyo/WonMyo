import { sql, type SQL } from 'drizzle-orm';
import { integer, type SQLiteColumn } from 'drizzle-orm/sqlite-core';

// Conventions from docs/design/data-model.md §2: times are UTC epoch
// milliseconds, and user data is soft-deleted.

/** Sync columns of a table that holds only user data. */
export const syncColumns = {
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
};

/** Sync columns of a table that also holds built-in rows, where they stay null. */
export const optionalSyncColumns = {
  createdAt: integer('created_at'),
  updatedAt: integer('updated_at'),
  deletedAt: integer('deleted_at'),
};

/** `column IN ('a', 'b')` for a CHECK constraint. The values come from `core`. */
export function isOneOf(column: SQLiteColumn, values: readonly (string | number)[]): SQL {
  const list = values.map((value) => (typeof value === 'number' ? value : `'${value}'`));
  return sql`${column} in (${sql.raw(list.join(', '))})`;
}

/** The values of a Zod enum as the non-empty list that Drizzle asks for. */
export function enumValues<T extends string>(schema: { options: T[] }): [T, ...T[]] {
  const [first, ...rest] = schema.options;
  if (first === undefined) throw new Error('An enum needs at least one value');
  return [first, ...rest];
}
