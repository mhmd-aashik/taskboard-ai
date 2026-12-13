import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, asc, max, inArray } from 'drizzle-orm';

import { DATABASE } from '../database/database.constants.js';
import * as schema from '../database/schema/index.js';

import { POSITION_GAP } from '../common/constants/ordering.js';
import { CreateListDto } from './dto/create-list.dto.js';
import { UpdateListDto } from './dto/update-list.dto.js';
import { calculatePosition } from '../common/utils/ordering.js';
import { ReorderListDto } from './dto/reorder-list.dto.js';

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

  async reorder(userId: string, listId: string, dto: ReorderListDto) {
    return this.db.transaction(async (tx) => {
      // 1. Find the parent board and verify ownership
      const [parent] = await tx
        .select({
          boardId: boards.id,
        })
        .from(lists)
        .innerJoin(boards, eq(lists.boardId, boards.id))
        .where(
          and(
            eq(lists.id, listId),
            eq(boards.ownerId, userId),
            eq(boards.isArchived, false),
          ),
        )
        .for('update', { of: boards });

      if (!parent) {
        throw new NotFoundException('List not found');
      }

      // 2. Retrieve lists in their current order
      const orderedLists = await tx
        .select()
        .from(lists)
        .where(eq(lists.boardId, parent.boardId))
        .orderBy(asc(lists.position), asc(lists.id));

      // 3. Find the list being moved
      const currentIndex = orderedLists.findIndex((list) => list.id === listId);

      if (currentIndex === -1) {
        throw new NotFoundException('List not found');
      }

      // 4. Validate target index
      if (dto.targetIndex >= orderedLists.length) {
        throw new BadRequestException('Invalid target index');
      }

      // 5. No movement required
      if (currentIndex === dto.targetIndex) {
        return orderedLists;
      }

      // 6. Reorder the array
      const [movingList] = orderedLists.splice(currentIndex, 1);

      orderedLists.splice(dto.targetIndex, 0, movingList);

      // 7. Identify neighbouring lists
      const previous = orderedLists[dto.targetIndex - 1];

      const next = orderedLists[dto.targetIndex + 1];

      // 8. Calculate the new position
      const newPosition = calculatePosition(previous?.position, next?.position);

      // 9. Rebalance if no position is available
      if (newPosition === null) {
        for (const [index, list] of orderedLists.entries()) {
          await tx
            .update(lists)
            .set({
              position: index * POSITION_GAP,
              updatedAt: new Date(),
            })
            .where(
              and(eq(lists.id, list.id), eq(lists.boardId, parent.boardId)),
            );
        }
      } else {
        // 10. Update only the moved list
        const [updated] = await tx
          .update(lists)
          .set({
            position: newPosition,
            updatedAt: new Date(),
          })
          .where(and(eq(lists.id, listId), eq(lists.boardId, parent.boardId)))
          .returning();

        if (!updated) {
          throw new NotFoundException('List not found');
        }
      }

      // 11. Return the latest list order
      return tx
        .select()
        .from(lists)
        .where(eq(lists.boardId, parent.boardId))
        .orderBy(asc(lists.position), asc(lists.id));
    });
  }
}
