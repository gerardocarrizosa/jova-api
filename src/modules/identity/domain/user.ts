import { Uuid } from '@shared/domain/uuid';

export enum Role {
  Administrator = 'administrator',
  Employee = 'employee',
}

interface UserProps {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Agregado raíz del dominio Identity. Inmutable en Fase 1 (sin CRUD de usuarios). */
export class User {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly fullName: string;
  readonly role: Role;
  readonly active: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.fullName = props.fullName;
    this.role = props.role;
    this.active = props.active;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static create(
    props: Pick<UserProps, 'email' | 'passwordHash' | 'fullName' | 'role'>,
  ): User {
    const now = new Date();
    return new User({
      id: Uuid.create(),
      email: props.email.trim().toLowerCase(),
      passwordHash: props.passwordHash,
      fullName: props.fullName.trim(),
      role: props.role,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Rehidratación desde persistencia, sin re-validar invariantes. */
  static restore(props: UserProps): User {
    return new User(props);
  }

  canLogin(): boolean {
    return this.active;
  }

  isAdministrator(): boolean {
    return this.role === Role.Administrator;
  }

  updateProfile(props: { fullName?: string; role?: Role }): User {
    return new User({
      ...this,
      fullName: props.fullName?.trim() ?? this.fullName,
      role: props.role ?? this.role,
      updatedAt: new Date(),
    });
  }

  setActive(active: boolean): User {
    return new User({
      ...this,
      active,
      updatedAt: new Date(),
    });
  }
}
