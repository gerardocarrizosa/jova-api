import 'dotenv/config';
import { DataSource } from 'typeorm';

import { Category } from '@modules/catalog/domain/category';
import { CategoryMapper } from '@modules/catalog/infrastructure/persistence/catalog.mappers';
import { CategoryOrmEntity } from '@modules/catalog/infrastructure/persistence/category.orm-entity';
import { Role } from '@modules/identity/domain/user';
import { User } from '@modules/identity/domain/user';
import { UserMapper } from '@modules/identity/infrastructure/persistence/user.mapper';
import { UserOrmEntity } from '@modules/identity/infrastructure/persistence/user.orm-entity';
import { Argon2PasswordHasher } from '@modules/identity/infrastructure/security/argon2-password-hasher';

import dataSource from '../data-source';

async function seedDefaultUser(db: DataSource): Promise<void> {
  const repository = db.getRepository(UserOrmEntity);
  const hasher = new Argon2PasswordHasher();

  const email = process.env.DEFAULT_USER_EMAIL;
  const password = process.env.DEFAULT_USER_PASSWORD;

  if (!email || !password) {
    console.log(
      '! DEFAULT_USER_EMAIL or DEFAULT_USER_PASSWORD not set; skipping default user seed',
    );
    return;
  }

  const exists = await repository.findOneBy({ email });
  if (exists) {
    console.log(`- user ${email} already exists, skipping`);
    return;
  }

  const passwordHash = await hasher.hash(password);
  const user = User.create({
    email,
    passwordHash,
    fullName: 'Gerardo Carrizosa',
    role: Role.Administrator,
  });
  await repository.save(UserMapper.toOrm(user));
  console.log(`+ default user ${email} created (administrator)`);
}

const SEED_CATEGORIES = ['Café', 'Té', 'Frappé', 'Pan', 'Postres', 'Extras'];

async function seedCategories(db: DataSource): Promise<void> {
  const repository = db.getRepository(CategoryOrmEntity);

  for (const name of SEED_CATEGORIES) {
    const exists = await repository.findOneBy({ name });
    if (exists) {
      console.log(`- category ${name} already exists, skipping`);
      continue;
    }
    await repository.save(CategoryMapper.toOrm(Category.create(name)));
    console.log(`+ category ${name} created`);
  }
}

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
    await seedDefaultUser(dataSource);
    await seedCategories(dataSource);
    console.log('Seed completed.');
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
