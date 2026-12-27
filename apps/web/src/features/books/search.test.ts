import { describe, expect, it } from 'vitest';

import { hasActiveFilters, sidebarFilterCount, toBookListQuery } from './search';

const authorId = '11111111-1111-4111-8111-111111111111';
const genreId = '22222222-2222-4222-8222-222222222222';
const sagaId = '33333333-3333-4333-8333-333333333333';

describe('toBookListQuery', () => {
  it('traduce la página a limit/offset de 10 en 10', () => {
    expect(toBookListQuery({ page: 1 })).toEqual({ limit: 10, offset: 0 });
    expect(toBookListQuery({ page: 3 })).toMatchObject({ limit: 10, offset: 20 });
  });

  it('quita un q vacío o solo de espacios y conserva el resto', () => {
    expect(toBookListQuery({ q: '', page: 1 }).q).toBeUndefined();
    expect(toBookListQuery({ q: '   ', page: 1 }).q).toBeUndefined();
    expect(toBookListQuery({ q: 'fund', page: 1 }).q).toBe('fund');
  });

  it('conserva loaned: false y pasa los ids tal cual', () => {
    expect(toBookListQuery({ loaned: false, authorId, genreId, sagaId, page: 1 })).toEqual({
      loaned: false,
      authorId,
      genreId,
      sagaId,
      limit: 10,
      offset: 0,
    });
  });
});

describe('sidebarFilterCount y hasActiveFilters', () => {
  it('cuenta los filtros del lateral, también loaned: false, y no q', () => {
    expect(sidebarFilterCount({})).toBe(0);
    expect(sidebarFilterCount({ loaned: false })).toBe(1);
    expect(sidebarFilterCount({ loaned: true, authorId, genreId, sagaId })).toBe(4);
    expect(sidebarFilterCount({ q: 'fund', page: 1 })).toBe(0);
  });

  it('hasActiveFilters es verdadero solo con q', () => {
    expect(hasActiveFilters({ page: 1 })).toBe(false);
    expect(hasActiveFilters({ q: 'fund', page: 1 })).toBe(true);
    expect(hasActiveFilters({ q: '  ', page: 1 })).toBe(false);
    expect(hasActiveFilters({ genreId, page: 1 })).toBe(true);
  });
});
