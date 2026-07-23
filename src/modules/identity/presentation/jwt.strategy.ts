import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UnauthorizedError } from '@shared/domain/domain-error';

import { AccessTokenPayload } from '../application/ports/token-signer.port';
import { Role } from '../domain/user';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: Role;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /** El payload ya viene verificado (firma + expiración). Se adjunta a request.user. */
  validate(payload: AccessTokenPayload): AuthenticatedUser {
    if (!payload.sub || !payload.role) {
      throw new UnauthorizedError('Malformed token');
    }
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
