import { describe, expect, it } from 'vitest';

import { toQueryString } from './query-string.js';

describe('toQueryString', () => {
  it('sin query o con todo vacío devuelve texto vacío', () => {
    expect(toQueryString()).toBe('');
    expect(toQueryString({ a: undefined, b: null })).toBe('');
  });

  it('omite los textos vacíos o solo con espacios', () => {
    expect(toQueryString({ q: '', limit: 20 })).toBe('?limit=20');
    expect(toQueryString({ q: '   ' })).toBe('');
  });

  it('convierte números y booleanos en el orden de las claves', () => {
    expect(toQueryString({ limit: 20, offset: 40, loaned: false })).toBe(
      '?limit=20&offset=40&loaned=false',
    );
  });

  it('escapa tildes y espacios', () => {
    const qs = toQueryString({ q: 'García Márquez' });
    expect(qs).toBe('?q=Garc%C3%ADa+M%C3%A1rquez');
    expect(new URLSearchParams(qs).get('q')).toBe('García Márquez');
  });
});
