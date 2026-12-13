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

import { ListsService } from './lists.service.js';
import { CreateListDto } from './dto/create-list.dto.js';
import { UpdateListDto } from './dto/update-list.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ReorderListDto } from './dto/reorder-list.dto.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post('boards/:boardId/lists')
  create(
    @CurrentUser('id') userId: string,
    @Param('boardId', ParseUUIDPipe) boardId: string,
    @Body() dto: CreateListDto,
  ) {
    return this.listsService.create(userId, boardId, dto);
  }

  @Get('boards/:boardId/lists')
  findAll(
    @CurrentUser('id') userId: string,
    @Param('boardId', ParseUUIDPipe) boardId: string,
  ) {
    return this.listsService.findAll(userId, boardId);
  }

  @Patch('lists/:id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) listId: string,
    @Body() dto: UpdateListDto,
  ) {
    return this.listsService.update(userId, listId, dto);
  }

  @Delete('lists/:id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) listId: string,
  ) {
    return this.listsService.remove(userId, listId);
  }

  @Patch('lists/:id/reorder')
  reorder(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe)
    listId: string,
    @Body() dto: ReorderListDto,
  ) {
    return this.listsService.reorder(userId, listId, dto);
  }
}
