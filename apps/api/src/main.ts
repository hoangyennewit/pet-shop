import 'reflect-metadata';

import { ValidationPipe, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule, ObserveInstrument } from './app.module.js';
import { getEnv } from './config/env.js';
import { configureApp } from './setup.js';

async function bootstrap() {
  const env = getEnv();

  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  configureApp(app);

  app.enableShutdownHooks();

  await app.listen(env.port);

  new Logger('Bootstrap').log(
    `API chạy tại http://localhost:${env.port}/api/v1`,
  );
}

await bootstrap();