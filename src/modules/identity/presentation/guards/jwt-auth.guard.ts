import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { UnauthorizedError } from '@shared/domain/domain-error';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest<TUser>(err: unknown, user: TUser | false): TUser {
    if (err || !user) {
      throw new UnauthorizedError('Missing or invalid access token');
    }
    return user;
  }
}
