import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { and, eq, asc, max, inArray, ne } from 'drizzle-orm';

import { DATABASE } from '../database/database.constants.js';
import * as schema from '../database/schema/index.js';

import { POSITION_GAP } from '../common/constants/ordering.js';

import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { calculatePosition } from '../common/utils/ordering.js';
import { MoveTaskDto } from './dto/move-task.dto.js';
import {
  lockBoard,
  incrementBoardVersion,
} from '../common/database/board-lock.js';

const { boards, lists, tasks } = schema;

@Injectable()
export class TasksService {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  private ownedLists(userId: string) {
    return this.db
      .select({ id: lists.id })
      .from(lists)
      .innerJoin(boards, eq(lists.boardId, boards.id))
      .where(and(eq(boards.ownerId, userId), eq(boards.isArchived, false)));
  }

  async create(userId: string, listId: string, dto: CreateTaskDto) {
    return this.db.transaction(async (tx) => {
      const [parent] = await tx
        .select({
          boardId: lists.boardId,
        })
        .from(lists)
        .where(eq(lists.id, listId));

      if (!parent) {
        throw new NotFoundException('List not found');
      }

      await lockBoard(tx, parent.boardId, userId);

      // Revalidate list after acquiring board lock
      const [list] = await tx
        .select()
        .from(lists)
        .where(and(eq(lists.id, listId), eq(lists.boardId, parent.boardId)));

      if (!list) {
        throw new NotFoundException('List not found');
      }

      const [result] = await tx
        .select({
          position: max(tasks.position),
        })
        .from(tasks)
        .where(eq(tasks.listId, listId));

      const position = calculatePosition(result.position ?? undefined);

      if (position === null) {
        throw new ConflictException('Task positions require rebalancing');
      }

      const [task] = await tx
        .insert(tasks)
        .values({
          listId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          position,
        })
        .returning();

      await incrementBoardVersion(tx, parent.boardId);

      return task;
    });
  }

  async findAll(userId: string, listId: string) {
    const list = await this.db.query.lists.findFirst({
      where: and(
        eq(lists.id, listId),
        inArray(lists.id, this.ownedLists(userId)),
      ),
      with: {
        tasks: {
          orderBy: [asc(tasks.position), asc(tasks.id)],
        },
      },
    });

    if (!list) {
      throw new NotFoundException('List not found');
    }

    return list.tasks;
  }

  async findOne(userId: string, taskId: string) {
    const [task] = await this.db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.id, taskId),
          inArray(tasks.listId, this.ownedLists(userId)),
        ),
      );

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException('No fields to update');
    }

    const [task] = await this.db
      .update(tasks)
      .set({
        title: dto.title,
        description: dto.description,
        priority: dto.priority,

        dueDate:
          dto.dueDate === undefined
            ? undefined
            : dto.dueDate === null
              ? null
              : new Date(dto.dueDate),

        updatedAt: new Date(),
      })
      .where(
        and(
          eq(tasks.id, taskId),
          inArray(tasks.listId, this.ownedLists(userId)),
        ),
      )
      .returning();

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async remove(userId: string, taskId: string) {
    const [task] = await this.db
      .delete(tasks)
      .where(
        and(
          eq(tasks.id, taskId),
          inArray(tasks.listId, this.ownedLists(userId)),
        ),
      )
      .returning();

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return {
      message: 'Task deleted successfully',
      id: task.id,
    };
  }

  async move(userId: string, taskId: string, dto: MoveTaskDto) {
    return this.db.transaction(async (tx) => {
      // 1. Resolve the parent board
      const [parent] = await tx
        .select({
          boardId: boards.id,
        })
        .from(tasks)
        .innerJoin(lists, eq(tasks.listId, lists.id))
        .innerJoin(boards, eq(lists.boardId, boards.id))
        .where(
          and(
            eq(tasks.id, taskId),
            eq(boards.ownerId, userId),
            eq(boards.isArchived, false),
          ),
        );

      if (!parent) {
        throw new NotFoundException('Task not found');
      }

      // 2. Lock the board and check version
      await lockBoard(tx, parent.boardId, userId, dto.expectedVersion);

      // 3. Re-read task after acquiring lock
      const [current] = await tx
        .select({
          task: tasks,
        })
        .from(tasks)
        .innerJoin(lists, eq(tasks.listId, lists.id))
        .where(and(eq(tasks.id, taskId), eq(lists.boardId, parent.boardId)));

      if (!current) {
        throw new NotFoundException('Task not found');
      }

      // 4. Validate destination
      const [destination] = await tx
        .select()
        .from(lists)
        .where(
          and(
            eq(lists.id, dto.targetListId),
            eq(lists.boardId, parent.boardId),
          ),
        );

      if (!destination) {
        throw new NotFoundException('Destination list not found');
      }

      // 5. Retrieve destination cards
      const destinationTasks = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.listId, dto.targetListId), ne(tasks.id, taskId)))
        .orderBy(asc(tasks.position), asc(tasks.id));

      if (dto.targetIndex > destinationTasks.length) {
        throw new BadRequestException('Invalid target index');
      }

      // 6. Calculate position
      const position = calculatePosition(
        destinationTasks[dto.targetIndex - 1]?.position,
        destinationTasks[dto.targetIndex]?.position,
      );

      // 7. Rebalance when required
      if (position === null) {
        destinationTasks.splice(dto.targetIndex, 0, current.task);

        for (const [index, task] of destinationTasks.entries()) {
          await tx
            .update(tasks)
            .set({
              listId: dto.targetListId,
              position: index * POSITION_GAP,
              updatedAt: new Date(),
            })
            .where(eq(tasks.id, task.id));
        }
      } else {
        await tx
          .update(tasks)
          .set({
            listId: dto.targetListId,
            position,
            updatedAt: new Date(),
          })
          .where(eq(tasks.id, taskId));
      }

      // 8. Increment board version
      const boardVersion = await incrementBoardVersion(tx, parent.boardId);

      // 9. Return updated task
      const [updatedTask] = await tx
        .select()
        .from(tasks)
        .where(eq(tasks.id, taskId));

      return {
        task: updatedTask,
        sourceListId: current.task.listId,
        targetListId: dto.targetListId,
        rebalanced: position === null,
        boardVersion,
      };
    });
  }
}
