import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema/users.js';

export const DATABASE = Symbol('DATABASE');

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return drizzle(config.getOrThrow<string>('DATABASE_URL'), { schema });
      },
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
