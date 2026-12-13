import { Controller, Get, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/interfaces/auth-user.interface.js';

@Controller('boards')
@UseGuards(JwtAuthGuard)
export class BoardsController {
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return {
      message: 'Protected board endpoint',
      user,
    };
  }
}
