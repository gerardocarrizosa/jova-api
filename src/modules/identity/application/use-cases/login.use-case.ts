import { Inject, Injectable } from '@nestjs/common';

import { UnauthorizedError } from '@shared/domain/domain-error';

import type { UserRepository } from '../../domain/user.repository';
import { USER_REPOSITORY } from '../../domain/user.repository';
import type { PasswordHasher } from '../ports/password-hasher.port';
import { PASSWORD_HASHER } from '../ports/password-hasher.port';
import type { TokenSigner } from '../ports/token-signer.port';
import { TOKEN_SIGNER } from '../ports/token-signer.port';
import { toUserView, UserView } from '../user.view';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginOutput {
  accessToken: string;
  user: UserView;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SIGNER) private readonly tokens: TokenSigner,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.users.findByEmail(input.email.trim().toLowerCase());
    if (!user || !user.canLogin()) {
      throw new UnauthorizedError();
    }

    const validPassword = await this.hasher.verify(
      user.passwordHash,
      input.password,
    );
    if (!validPassword) {
      throw new UnauthorizedError();
    }

    const accessToken = await this.tokens.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return { accessToken, user: toUserView(user) };
  }
}
