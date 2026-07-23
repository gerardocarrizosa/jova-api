import type { Server } from 'node:http';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { Role, User } from '../src/modules/identity/domain/user';
import { UserMapper } from '../src/modules/identity/infrastructure/persistence/user.mapper';
import { UserOrmEntity } from '../src/modules/identity/infrastructure/persistence/user.orm-entity';
import { Argon2PasswordHasher } from '../src/modules/identity/infrastructure/security/argon2-password-hasher';
import { GlobalExceptionFilter } from '../src/shared/infrastructure/http/global-exception.filter';

export interface SeedCredential {
  email: string;
  password: string;
  role: Role;
}

export interface E2eCleanupPayload {
  orderIds?: string[];
  productIds?: string[];
  categoryIds?: string[];
  userEmails?: string[];
}

/**
 * Elimina **solo** los registros creados por la suite e2e actual.
 * NUNCA trunca tablas completas; usa los IDs/emails proporcionados para no
 * tocar datos ajenos a la corrida.
 */
export async function cleanupE2eData(
  dataSource: DataSource,
  payload: E2eCleanupPayload,
): Promise<void> {
  const {
    orderIds = [],
    productIds = [],
    categoryIds = [],
    userEmails = [],
  } = payload;

  const queryRunner = dataSource.createQueryRunner();
  try {
    await queryRunner.connect();
    await queryRunner.startTransaction();

    if (orderIds.length > 0) {
      await queryRunner.query(
        `DELETE FROM order_item_modifiers
         WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id = ANY($1))`,
        [orderIds],
      );
      await queryRunner.query(
        'DELETE FROM order_items WHERE order_id = ANY($1)',
        [orderIds],
      );
      await queryRunner.query('DELETE FROM payments WHERE order_id = ANY($1)', [
        orderIds,
      ]);
      await queryRunner.query('DELETE FROM orders WHERE id = ANY($1)', [
        orderIds,
      ]);
    }

    if (productIds.length > 0) {
      await queryRunner.query(
        'DELETE FROM product_images WHERE product_id = ANY($1)',
        [productIds],
      );
      await queryRunner.query(
        'DELETE FROM product_modifiers WHERE product_id = ANY($1)',
        [productIds],
      );
      await queryRunner.query('DELETE FROM products WHERE id = ANY($1)', [
        productIds,
      ]);
    }

    if (categoryIds.length > 0) {
      await queryRunner.query('DELETE FROM categories WHERE id = ANY($1)', [
        categoryIds,
      ]);
    }

    if (userEmails.length > 0) {
      await queryRunner.query('DELETE FROM users WHERE email = ANY($1)', [
        userEmails,
      ]);
    }

    await queryRunner.commitTransaction();
  } catch (err) {
    await queryRunner.rollbackTransaction();
    throw err;
  } finally {
    await queryRunner.release();
  }
}

export const ADMIN: SeedCredential = {
  email: 'e2e-admin@jova.local',
  password: 'Admin123!',
  role: Role.Administrator,
};

export const EMPLOYEE: SeedCredential = {
  email: 'e2e-employee@jova.local',
  password: 'Employee123!',
  role: Role.Employee,
};

/** Arranca la app con la misma configuración global que `main.ts` (sin listen). */
export async function createTestApp(): Promise<INestApplication<Server>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  await app.init();

  await ensureUser(app, ADMIN);
  await ensureUser(app, EMPLOYEE);
  return app;
}

async function ensureUser(
  app: INestApplication,
  cred: SeedCredential,
): Promise<void> {
  const dataSource = app.get(DataSource);
  const repository = dataSource.getRepository(UserOrmEntity);
  const exists = await repository.findOneBy({ email: cred.email });
  if (exists) return;

  const passwordHash = await new Argon2PasswordHasher().hash(cred.password);
  const user = User.create({
    email: cred.email,
    passwordHash,
    fullName: cred.email,
    role: cred.role,
  });
  // Idempotente ante una inserción concurrente (unique en email): si otra
  // suite lo insertó primero, ignoramos el conflicto.
  await repository
    .createQueryBuilder()
    .insert()
    .values(UserMapper.toOrm(user))
    .orIgnore()
    .execute();
}
