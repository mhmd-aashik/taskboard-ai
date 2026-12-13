import { Injectable, Inject, NotFoundException } from '@nestjs/common';

import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, asc, max, inArray } from 'drizzle-orm';

import { DATABASE } from '../database/database.constants.js';
import * as schema from '../database/schema/index.js';

import { POSITION_GAP } from '../common/constants/ordering.js';
import { CreateListDto } from './dto/create-list.dto.js';
import { UpdateListDto } from './dto/update-list.dto.js';

const { boards, lists } = schema;

@Injectable()
export class ListsService {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  private ownedBoards(userId: string) {
    return this.db
      .select({ id: boards.id })
      .from(boards)
      .where(and(eq(boards.ownerId, userId), eq(boards.isArchived, false)));
  }

  async create(userId: string, boardId: string, dto: CreateListDto) {
    return this.db.transaction(async (tx) => {
      const [board] = await tx
        .select({ id: boards.id })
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

      const [result] = await tx
        .select({
          maxPosition: max(lists.position),
        })
        .from(lists)
        .where(eq(lists.boardId, boardId));

      const position =
        result.maxPosition === null ? 0 : result.maxPosition + POSITION_GAP;

      const [list] = await tx
        .insert(lists)
        .values({
          boardId,
          title: dto.title,
          position,
        })
        .returning();

      return list;
    });
  }

  async findAll(userId: string, boardId: string) {
    const board = await this.db.query.boards.findFirst({
      where: and(
        eq(boards.id, boardId),
        eq(boards.ownerId, userId),
        eq(boards.isArchived, false),
      ),
      with: {
        lists: {
          orderBy: [asc(lists.position), asc(lists.id)],
        },
      },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return board.lists;
  }

  async update(userId: string, listId: string, dto: UpdateListDto) {
    const [list] = await this.db
      .update(lists)
      .set({
        title: dto.title,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(lists.id, listId),
          inArray(lists.boardId, this.ownedBoards(userId)),
        ),
      )
      .returning();

    if (!list) {
      throw new NotFoundException('List not found');
    }

    return list;
  }

  async remove(userId: string, listId: string) {
    const [list] = await this.db
      .delete(lists)
      .where(
        and(
          eq(lists.id, listId),
          inArray(lists.boardId, this.ownedBoards(userId)),
        ),
      )
      .returning();

    if (!list) {
      throw new NotFoundException('List not found');
    }

    return {
      message: 'List deleted successfully',
      id: list.id,
    };
  }
}
