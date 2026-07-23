import { Inject, Injectable } from '@nestjs/common';

import { ConflictError } from '@shared/domain/domain-error';

import { Role, User } from '../../domain/user';
import type { UserRepository } from '../../domain/user.repository';
import { USER_REPOSITORY } from '../../domain/user.repository';
import type { PasswordHasher } from '../ports/password-hasher.port';
import { PASSWORD_HASHER } from '../ports/password-hasher.port';
import { toUserView, UserView } from '../user.view';

export interface CreateUserInput {
  email: string;
  password: string;
  fullName: string;
  role: Role;
}

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: CreateUserInput): Promise<UserView> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = User.create({
      email: normalizedEmail,
      passwordHash,
      fullName: input.fullName.trim(),
      role: input.role,
    });

    await this.users.save(user);
    return toUserView(user);
  }
}
