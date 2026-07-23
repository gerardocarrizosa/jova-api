import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { EnvironmentVariables } from './shared/infrastructure/config/env.validation';
import { GlobalExceptionFilter } from './shared/infrastructure/http/global-exception.filter';
import { LoggingInterceptor } from './shared/infrastructure/http/logging.interceptor';
import { setupSwagger } from './shared/infrastructure/swagger/setup-swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<EnvironmentVariables, true>);

  app.setGlobalPrefix('api');
  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Imágenes de productos servidas como estáticos (adapter local; migrable a R2/S3)
  const uploadsDir = resolve(config.get('UPLOADS_DIR', { infer: true }));
  mkdirSync(uploadsDir, { recursive: true });
  app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });

  setupSwagger(app);

  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
