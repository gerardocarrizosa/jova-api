import 'dotenv/config';
import { DataSource } from 'typeorm';

import { SnakeNamingStrategy } from './snake-naming.strategy';

/**
 * DataSource para el CLI de TypeORM (migration:generate / run / revert).
 * La app NO usa este archivo: se configura vía TypeOrmModule.forRootAsync.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: ['src/modules/**/*.orm-entity.ts'],
  migrations: ['src/shared/infrastructure/database/migrations/*.ts'],
  namingStrategy: new SnakeNamingStrategy(),
});
