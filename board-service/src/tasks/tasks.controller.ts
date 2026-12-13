import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { TasksService } from './tasks.service.js';

import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { MoveTaskDto } from './dto/move-task.dto.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('lists/:listId/tasks')
  create(
    @CurrentUser('id') userId: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(userId, listId, dto);
  }

  @Get('lists/:listId/tasks')
  findAll(
    @CurrentUser('id') userId: string,
    @Param('listId', ParseUUIDPipe) listId: string,
  ) {
    return this.tasksService.findAll(userId, listId);
  }

  @Get('tasks/:id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.findOne(userId, taskId);
  }

  @Patch('tasks/:id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(userId, taskId, dto);
  }

  @Delete('tasks/:id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.remove(userId, taskId);
  }

  @Patch('tasks/:id/move')
  move(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe)
    taskId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasksService.move(userId, taskId, dto);
  }
}
