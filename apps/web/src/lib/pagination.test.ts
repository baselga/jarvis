import { describe, expect, it } from 'vitest';

import { pageItems, toPageQuery } from './pagination';

describe('toPageQuery', () => {
  it('traduce la página a limit y offset', () => {
    expect(toPageQuery(1)).toEqual({ limit: 50, offset: 0 });
    expect(toPageQuery(3)).toEqual({ limit: 50, offset: 100 });
  });

  it('acepta otro tamaño de página', () => {
    expect(toPageQuery(3, 12)).toEqual({ limit: 12, offset: 24 });
  });
});

describe('pageItems', () => {
  it('con 7 páginas o menos, las devuelve todas', () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
    expect(pageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('con más, la primera, la última y la actual ±1, con «…» en los huecos', () => {
    expect(pageItems(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
    expect(pageItems(1, 10)).toEqual([1, 2, '…', 10]);
    expect(pageItems(10, 10)).toEqual([1, '…', 9, 10]);
  });

  it('sin «…» entre dos páginas seguidas', () => {
    expect(pageItems(3, 10)).toEqual([1, 2, 3, 4, '…', 10]);
  });
});
