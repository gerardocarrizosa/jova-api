import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import {
  AccessTokenPayload,
  TokenSigner,
} from '../../application/ports/token-signer.port';

@Injectable()
export class JwtTokenSigner implements TokenSigner {
  constructor(private readonly jwtService: JwtService) {}

  sign(payload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }
}
