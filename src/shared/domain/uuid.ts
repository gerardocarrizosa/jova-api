import { randomUUID } from 'node:crypto';

import { DomainValidationError } from './domain-error';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const Uuid = {
  create(): string {
    return randomUUID();
  },

  ensure(value: string, context = 'id'): string {
    if (!UUID_REGEX.test(value)) {
      throw new DomainValidationError(
        `Invalid ${context}: "${value}" is not a valid UUID`,
      );
    }
    return value.toLowerCase();
  },
};
