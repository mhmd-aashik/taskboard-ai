import { ConflictException, NotFoundException } from '@nestjs/common';

import { and, eq, sql } from 'drizzle-orm';

import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from '../../database/schema/index.js';

const { boards } = schema;

type Database = NodePgDatabase<typeof schema>;

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export async function lockBoard(
  tx: Transaction,
  boardId: string,
  userId: string,
  expectedVersion?: number,
) {
  const [board] = await tx
    .select()
    .from(boards)
    .where(
      and(
        eq(boards.id, boardId),
        eq(boards.ownerId, userId),
        eq(boards.isArchived, false),
      ),
    )
    .for('update');

  if (!board) {
    throw new NotFoundException('Board not found');
  }

  if (expectedVersion !== undefined && board.version !== expectedVersion) {
    throw new ConflictException({
      code: 'BOARD_VERSION_CONFLICT',
      message: 'Board has been modified',
      expectedVersion,
      currentVersion: board.version,
    });
  }

  return board;
}

export async function incrementBoardVersion(tx: Transaction, boardId: string) {
  const [board] = await tx
    .update(boards)
    .set({
      version: sql`${boards.version} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(boards.id, boardId))
    .returning({
      version: boards.version,
    });

  if (!board) {
    throw new NotFoundException('Board not found');
  }

  return board.version;
}
