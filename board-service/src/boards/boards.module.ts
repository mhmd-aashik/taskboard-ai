import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BoardsController } from './boards.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [BoardsController],
})
export class BoardsModule {}
