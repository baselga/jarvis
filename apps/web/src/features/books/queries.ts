import type { BookListQuery } from '@jarvis/schemas';
import { queryOptions } from '@tanstack/react-query';

import type { CatalogKind } from '@/features/catalog/catalog-config';
import { catalogQueries } from '@/features/catalog/queries';
import { api } from '@/lib/api';

export const bookQueries = {
  all: ['books'] as const,
  list: (query: BookListQuery) =>
    queryOptions({
      queryKey: ['books', 'list', query],
      queryFn: () => api.books.list(query),
    }),
};

// Opciones de los desplegables de autor, género y saga: la página más grande que da la API.
// Las comparten el loader y el componente, así que la clave es la misma y el dato ya está en caché.
export const FILTER_OPTIONS_QUERY = { limit: 200, offset: 0 };

export function bookFilterOptionsQuery(kind: CatalogKind) {
  return catalogQueries.list(kind, FILTER_OPTIONS_QUERY);
}
