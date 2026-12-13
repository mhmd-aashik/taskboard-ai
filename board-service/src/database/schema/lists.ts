import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

import { boards } from './boards.js';

export const lists = pgTable(
  'lists',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    boardId: uuid('board_id')
      .notNull()
      .references(() => boards.id, {
        onDelete: 'cascade',
      }),

    title: varchar('title', {
      length: 100,
    }).notNull(),

    position: integer('position').notNull(),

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
    index('lists_board_position_idx').on(table.boardId, table.position),
  ],
);

export type List = typeof lists.$inferSelect;
export type NewList = typeof lists.$inferInsert;
