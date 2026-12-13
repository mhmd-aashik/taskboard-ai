import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';

import { sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DATABASE } from '../database/database.constants.js';
import * as schema from '../database/schema/index.js';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  @Get()
  async check() {
    try {
      await this.db.execute(sql`SELECT 1`);

      return {
        status: 'ok',
        service: 'board-service',
        database: 'connected',
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'board-service',
        database: 'disconnected',
      });
    }
  }
}
