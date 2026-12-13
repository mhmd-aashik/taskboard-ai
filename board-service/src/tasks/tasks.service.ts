import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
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
      const [list] = await tx
        .select({ id: lists.id })
        .from(lists)
        .innerJoin(boards, eq(lists.boardId, boards.id))
        .where(
          and(
            eq(lists.id, listId),
            eq(boards.ownerId, userId),
            eq(boards.isArchived, false),
          ),
        )
        .for('update', { of: lists });

      if (!list) {
        throw new NotFoundException('List not found');
      }

      const [result] = await tx
        .select({
          maxPosition: max(tasks.position),
        })
        .from(tasks)
        .where(eq(tasks.listId, listId));

      const position =
        result.maxPosition === null ? 0 : result.maxPosition + POSITION_GAP;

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
      // 1. Verify ownership and lock the board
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
        )
        .for('update', { of: boards });

      if (!parent) {
        throw new NotFoundException('Task not found');
      }

      // 2. Retrieve the current task after locking
      const [task] = await tx
        .select()
        .from(tasks)
        .innerJoin(lists, eq(tasks.listId, lists.id))
        .where(and(eq(tasks.id, taskId), eq(lists.boardId, parent.boardId)))
        .for('update', { of: tasks });

      if (!task) {
        throw new NotFoundException('Task not found');
      }

      // 3. Validate the destination list
      const [targetList] = await tx
        .select()
        .from(lists)
        .where(
          and(
            eq(lists.id, dto.targetListId),
            eq(lists.boardId, parent.boardId),
          ),
        )
        .for('update');

      if (!targetList) {
        throw new NotFoundException('Destination list not found');
      }

      // 4. Retrieve destination cards
      // Exclude the moving card
      const destinationTasks = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.listId, dto.targetListId), ne(tasks.id, taskId)))
        .orderBy(asc(tasks.position), asc(tasks.id));

      // 5. Validate destination index
      if (dto.targetIndex > destinationTasks.length) {
        throw new BadRequestException('Invalid target index');
      }

      // 6. Identify neighbouring cards
      const previous = destinationTasks[dto.targetIndex - 1];

      const next = destinationTasks[dto.targetIndex];

      // 7. Calculate the new position
      const newPosition = calculatePosition(previous?.position, next?.position);

      // 8. Rebalance if required
      if (newPosition === null) {
        destinationTasks.splice(dto.targetIndex, 0, task.tasks);

        for (const [index, item] of destinationTasks.entries()) {
          await tx
            .update(tasks)
            .set({
              listId: dto.targetListId,
              position: index * POSITION_GAP,
              updatedAt: new Date(),
            })
            .where(eq(tasks.id, item.id));
        }
      } else {
        // 9. Update only the moved task
        await tx
          .update(tasks)
          .set({
            listId: dto.targetListId,
            position: newPosition,
            updatedAt: new Date(),
          })
          .where(eq(tasks.id, taskId));
      }

      // 10. Retrieve the updated task
      const [updatedTask] = await tx
        .select()
        .from(tasks)
        .where(eq(tasks.id, taskId));

      if (!updatedTask) {
        throw new NotFoundException('Task not found');
      }

      return {
        task: updatedTask,
        sourceListId: task.tasks.listId,
        targetListId: dto.targetListId,
        rebalanced: newPosition === null,
      };
    });
  }
}
