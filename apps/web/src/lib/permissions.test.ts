import type { Role } from '@jarvis/schemas';
import { describe, expect, it } from 'vitest';

import { type Action, can } from './permissions';

// La tabla de `docs/dominio.md`: admin todo, adulto todo menos usuarios, invitado nada.
const cases: [Role, Action, boolean][] = [
  ['admin', 'library:write', true],
  ['admin', 'readings:write-own', true],
  ['admin', 'account:edit', true],
  ['admin', 'users:manage', true],
  ['adult', 'library:write', true],
  ['adult', 'readings:write-own', true],
  ['adult', 'account:edit', true],
  ['adult', 'users:manage', false],
  ['guest', 'library:write', false],
  ['guest', 'readings:write-own', false],
  ['guest', 'account:edit', false],
  ['guest', 'users:manage', false],
];

describe('can', () => {
  it.each(cases)('%s → %s: %s', (role, action, expected) => {
    expect(can(role, action)).toBe(expected);
  });
});
