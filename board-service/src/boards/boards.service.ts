import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and, desc } from 'drizzle-orm';

import { DATABASE } from '../database/database.constants.js';
import * as schema from '../database/schema/index.js';

import { CreateBoardDto } from './dto/create-board.dto.js';
import { UpdateBoardDto } from './dto/update-board.dto.js';

const { boards } = schema;

@Injectable()
export class BoardsService {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(userId: string, dto: CreateBoardDto) {
    const [board] = await this.db
      .insert(boards)
      .values({
        ownerId: userId,
        title: dto.title,
        description: dto.description,
        background: dto.background,
      })
      .returning();

    return board;
  }

  async findAll(userId: string) {
    return this.db
      .select()
      .from(boards)
      .where(and(eq(boards.ownerId, userId), eq(boards.isArchived, false)))
      .orderBy(desc(boards.createdAt));
  }

  async findOne(userId: string, boardId: string) {
    const board = await this.db.query.boards.findFirst({
      where: (boards, { eq, and }) =>
        and(
          eq(boards.id, boardId),
          eq(boards.ownerId, userId),
          eq(boards.isArchived, false),
        ),

      with: {
        lists: {
          orderBy: (lists, { asc }) => [asc(lists.position), asc(lists.id)],

          with: {
            tasks: {
              orderBy: (tasks, { asc }) => [asc(tasks.position), asc(tasks.id)],
            },
          },
        },
      },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return board;
  }
  async update(userId: string, boardId: string, dto: UpdateBoardDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No fields to update');
    }

    const [board] = await this.db
      .update(boards)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(boards.id, boardId),
          eq(boards.ownerId, userId),
          eq(boards.isArchived, false),
        ),
      )
      .returning();

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return board;
  }

  async remove(userId: string, boardId: string) {
    const [board] = await this.db
      .update(boards)
      .set({
        isArchived: true,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(boards.id, boardId),
          eq(boards.ownerId, userId),
          eq(boards.isArchived, false),
        ),
      )
      .returning();

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return {
      message: 'Board archived successfully',
      id: board.id,
    };
  }
}
