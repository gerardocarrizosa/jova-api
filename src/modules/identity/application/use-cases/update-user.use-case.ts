import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError } from '@shared/domain/domain-error';

import { Role } from '../../domain/user';
import type { UserRepository } from '../../domain/user.repository';
import { USER_REPOSITORY } from '../../domain/user.repository';
import { toUserView, UserView } from '../user.view';

export interface UpdateUserInput {
  id: string;
  fullName?: string;
  role?: Role;
  active?: boolean;
}

@Injectable()
export class UpdateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(input: UpdateUserInput): Promise<UserView> {
    const user = await this.users.findById(input.id);
    if (!user) {
      throw new NotFoundError('User', input.id);
    }

    let updated = user;
    if (input.fullName !== undefined || input.role !== undefined) {
      updated = updated.updateProfile({
        fullName: input.fullName,
        role: input.role,
      });
    }
    if (input.active !== undefined) {
      updated = updated.setActive(input.active);
    }

    await this.users.save(updated);
    return toUserView(updated);
  }
}
