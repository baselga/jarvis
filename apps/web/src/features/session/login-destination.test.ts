import { describe, expect, it } from 'vitest';

import { loginDestination } from './login-destination';

describe('loginDestination', () => {
  it('sin redirect, va a /gestion/libros', () => {
    expect(loginDestination(undefined)).toBe('/gestion/libros');
  });

  it('una ruta del mismo origen se conserva con su search y su hash', () => {
    expect(loginDestination('/gestion/libros/abc?x=1')).toBe('/gestion/libros/abc?x=1');
    expect(loginDestination('/gestion/libros#arriba')).toBe('/gestion/libros#arriba');
  });

  it.each(['//otro.com', '/\\otro.com', 'https://otro.com/x'])(
    'otro origen (%s) se ignora',
    (redirect) => {
      expect(loginDestination(redirect)).toBe('/gestion/libros');
    },
  );

  it('nunca devuelve /login', () => {
    expect(loginDestination('/login?redirect=/x')).toBe('/gestion/libros');
  });
});
