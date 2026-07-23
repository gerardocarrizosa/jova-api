/**
 * Base de todos los errores de negocio.
 * La capa de presentación (GlobalExceptionFilter) los traduce a HTTP;
 * el dominio y los use cases nunca conocen códigos HTTP.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Violación de una regla o invariante de negocio (→ 400). */
export class DomainValidationError extends DomainError {
  readonly code = 'DOMAIN_VALIDATION';

  constructor(message: string) {
    super(message);
  }
}

/** El recurso solicitado no existe (→ 404). */
export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(resource: string, id?: string) {
    super(
      id ? `${resource} with id "${id}" not found` : `${resource} not found`,
    );
  }
}

/** Conflicto con el estado actual, p. ej. nombre duplicado (→ 409). */
export class ConflictError extends DomainError {
  readonly code = 'CONFLICT';

  constructor(message: string) {
    super(message);
  }
}

/** Credenciales inválidas o token ausente/expirado (→ 401). */
export class UnauthorizedError extends DomainError {
  readonly code = 'UNAUTHORIZED';

  constructor(message = 'Invalid credentials') {
    super(message);
  }
}
