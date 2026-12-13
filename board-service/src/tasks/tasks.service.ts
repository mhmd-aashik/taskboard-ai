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

import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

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
}
