import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { workoutSessions } from './log';

// docs/design/data-model.md §4.4: belongs to this device, never synced or
// exported.

/** The one unfinished entry or edit of a past workout. */
export const sessionDrafts = sqliteTable(
  'session_drafts',
  {
    /** Always 1, so that there can be only one draft. */
    id: integer('id').primaryKey(),
    /** The workout being edited, null for a new one. */
    sessionId: text('session_id').references(() => workoutSessions.id),
    payload: text('payload', { mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [check('session_drafts_single', sql`${t.id} = 1`)],
);
