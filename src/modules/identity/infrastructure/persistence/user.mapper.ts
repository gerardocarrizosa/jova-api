import { User } from '../../domain/user';
import { UserOrmEntity } from './user.orm-entity';

export const UserMapper = {
  toDomain(entity: UserOrmEntity): User {
    return User.restore({
      id: entity.id,
      email: entity.email,
      passwordHash: entity.passwordHash,
      fullName: entity.fullName,
      role: entity.role,
      active: entity.active,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  },

  toOrm(user: User): UserOrmEntity {
    const entity = new UserOrmEntity();
    entity.id = user.id;
    entity.email = user.email;
    entity.passwordHash = user.passwordHash;
    entity.fullName = user.fullName;
    entity.role = user.role;
    entity.active = user.active;
    entity.createdAt = user.createdAt;
    entity.updatedAt = user.updatedAt;
    return entity;
  },
};
