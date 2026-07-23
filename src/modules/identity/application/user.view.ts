import { Role, User } from '../domain/user';

/** Proyección segura del usuario para respuestas de API (nunca expone passwordHash). */
export interface UserView {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export function toUserView(user: User): UserView {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}
