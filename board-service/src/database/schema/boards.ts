import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  integer,
} from 'drizzle-orm/pg-core';

export const boards = pgTable(
  'boards',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    ownerId: uuid('owner_id').notNull(),

    title: varchar('title', {
      length: 100,
    }).notNull(),

    description: text('description'),

    background: varchar('background', {
      length: 50,
    })
      .default('#0079BF')
      .notNull(),

    isArchived: boolean('is_archived').default(false).notNull(),

    version: integer('version').default(1).notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('boards_owner_archived_idx').on(table.ownerId, table.isArchived),
  ],
);

export type Board = typeof boards.$inferSelect;
export type NewBoard = typeof boards.$inferInsert;
