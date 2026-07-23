import { Inject, Injectable } from '@nestjs/common';

import { UnauthorizedError } from '@shared/domain/domain-error';

import type { UserRepository } from '../../domain/user.repository';
import { USER_REPOSITORY } from '../../domain/user.repository';
import { toUserView, UserView } from '../user.view';

@Injectable()
export class GetProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(userId: string): Promise<UserView> {
    const user = await this.users.findById(userId);
    if (!user || !user.canLogin()) {
      throw new UnauthorizedError('User no longer has access');
    }
    return toUserView(user);
  }
}
