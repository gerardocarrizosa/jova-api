import { Role } from '../../domain/user';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

export const TOKEN_SIGNER = Symbol('TokenSigner');

export interface TokenSigner {
  sign(payload: AccessTokenPayload): Promise<string>;
}
