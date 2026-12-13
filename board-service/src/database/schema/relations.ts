import { relations } from 'drizzle-orm';

import { boards } from './boards.js';
import { lists } from './lists.js';
import { tasks } from './tasks.js';

export const boardsRelations = relations(boards, ({ many }) => ({
  lists: many(lists),
}));

export const listsRelations = relations(lists, ({ one, many }) => ({
  board: one(boards, {
    fields: [lists.boardId],
    references: [boards.id],
  }),

  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  list: one(lists, {
    fields: [tasks.listId],
    references: [lists.id],
  }),
}));
