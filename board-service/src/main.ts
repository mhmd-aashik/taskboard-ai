import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService);
  const port = Number(config.getOrThrow('PORT'));

  app.enableShutdownHooks();

  await app.listen(port);
}
await bootstrap();
