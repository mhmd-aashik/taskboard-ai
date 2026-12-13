import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

import { lists } from './lists.js';

export const taskPriority = pgEnum('task_priority', [
  'low',
  'medium',
  'high',
  'urgent',
]);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    listId: uuid('list_id')
      .notNull()
      .references(() => lists.id, {
        onDelete: 'cascade',
      }),

    title: varchar('title', {
      length: 200,
    }).notNull(),

    description: text('description'),

    position: integer('position').notNull(),

    priority: taskPriority('priority').default('medium').notNull(),

    dueDate: timestamp('due_date', {
      withTimezone: true,
    }),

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
    index('tasks_list_position_idx').on(table.listId, table.position),
  ],
);

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
