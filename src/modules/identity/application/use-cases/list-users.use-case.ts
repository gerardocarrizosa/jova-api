import { Inject, Injectable } from '@nestjs/common';

import type { UserRepository } from '../../domain/user.repository';
import { USER_REPOSITORY } from '../../domain/user.repository';
import { toUserView, UserView } from '../user.view';

@Injectable()
export class ListUsersUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(): Promise<UserView[]> {
    const users = await this.users.findAll();
    return users.map(toUserView);
  }
}
