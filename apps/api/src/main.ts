import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { getEnv } from './config/env.js';
import { configureApp } from './setup.js';

async function bootstrap() {
  const env = getEnv(); // fail fast nếu thiếu cấu hình bắt buộc ở production
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(env.port);
  new Logger('Bootstrap').log(`API chạy tại http://localhost:${env.port}/api/v1`);
}
await bootstrap();
