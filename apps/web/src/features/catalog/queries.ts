import type { Author, AuthorListQuery } from '@jarvis/schemas';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { CatalogKind } from './catalog-config';

// Los tres listados (y los tres tipos) son iguales: se usan los de autores como comunes.
export type CatalogListQuery = AuthorListQuery;
export type CatalogItem = Author;
export type CatalogList = { items: CatalogItem[]; total: number };

// La respuesta se normaliza a `{ items, total }` para que la pantalla no distinga el recurso.
const listCatalog: Record<CatalogKind, (query: CatalogListQuery) => Promise<CatalogList>> = {
  authors: async (query) => {
    const { authors, total } = await api.authors.list(query);
    return { items: authors, total };
  },
  genres: async (query) => {
    const { genres, total } = await api.genres.list(query);
    return { items: genres, total };
  },
  sagas: async (query) => {
    const { sagas, total } = await api.sagas.list(query);
    return { items: sagas, total };
  },
};

// Excepción documentada a `<recurso>Queries`: una factoría por tipo. La clave sigue empezando por
// el recurso (`['authors', 'list', query]`), así que se invalida por su prefijo como cualquier otra.
export const catalogQueries = {
  list: (kind: CatalogKind, query: CatalogListQuery) =>
    queryOptions({
      queryKey: [kind, 'list', query],
      queryFn: () => listCatalog[kind](query),
    }),
};

// El listado de libros muestra sus nombres: también se invalida.
function useInvalidateCatalog(kind: CatalogKind) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [kind] }),
      queryClient.invalidateQueries({ queryKey: ['books'] }),
    ]);
}

// Crear y renombrar son formularios: tratan ellos sus errores.
export function useCreateCatalogItem(kind: CatalogKind) {
  const invalidate = useInvalidateCatalog(kind);
  return useMutation({
    mutationFn: ({ name }: { name: string }) => api[kind].create({ name }),
    meta: { handlesErrors: true },
    onSuccess: invalidate,
  });
}

export function useRenameCatalogItem(kind: CatalogKind) {
  const invalidate = useInvalidateCatalog(kind);
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => api[kind].update(id, { name }),
    meta: { handlesErrors: true },
    onSuccess: invalidate,
  });
}

// Borrar va por la vía global: el `409` (tiene libros) sale como aviso con el `message` de la API.
export function useDeleteCatalogItem(kind: CatalogKind) {
  const invalidate = useInvalidateCatalog(kind);
  return useMutation({
    mutationFn: (id: string) => api[kind].delete(id),
    onSuccess: invalidate,
  });
}
