import type { AuthUser } from '@jarvis/schemas';

// Un usuario por rol, con la forma de `GET /auth/me`.
export const adminUser: AuthUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Ana',
  email: 'ana@jarvis.local',
  role: 'admin',
};

export const adultUser: AuthUser = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Luis',
  email: 'luis@jarvis.local',
  role: 'adult',
};

export const guestUser: AuthUser = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Eva',
  email: 'eva@jarvis.local',
  role: 'guest',
};
