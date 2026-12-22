import 'reflect-metadata';

import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppModule, ObserveInstrument } from './app.module.js';
import { getEnv } from './config/env.js';
import { configureApp } from './setup.js';

async function bootstrap() {
  const env = getEnv();

  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const config = app.get(ConfigService);

  app.use(helmet());
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: (
      config.get<string>('CORS_ORIGIN') ?? 'http://localhost:3000'
    )
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  });

  configureApp(app);

  app.enableShutdownHooks();

  await app.listen(env.port);

  new Logger('Bootstrap').log(
    `API chạy tại http://localhost:${env.port}/api/v1`,
  );
}

await bootstrap();