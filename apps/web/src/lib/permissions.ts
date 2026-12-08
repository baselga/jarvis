import type { Role } from '@jarvis/schemas';

export type Action = 'library:write' | 'readings:write-own' | 'account:edit' | 'users:manage';

// Espejo de la tabla de permisos de `docs/dominio.md`, solo para decidir qué se pinta: quien
// decide es la API (`403`). «Editar o borrar lecturas de otro» no lo puede nadie: no es acción.
const allowed: Record<Action, readonly Role[]> = {
  'library:write': ['admin', 'adult'], // libros, autores, géneros, sagas y préstamos
  'readings:write-own': ['admin', 'adult'],
  'account:edit': ['admin', 'adult'], // nombre y contraseña propios
  'users:manage': ['admin'],
};

export function can(role: Role, action: Action): boolean {
  return allowed[action].includes(role);
}

export const roleLabels: Record<Role, string> = {
  admin: 'admin',
  adult: 'adulto',
  guest: 'invitado',
};
