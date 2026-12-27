import type { BookListQuery } from '@jarvis/schemas';
import { z } from 'zod';

import { toPageQuery } from '@/lib/pagination';

// Search params del listado de libros (docs/rutas.md). Cada campo con `.catch()`: una URL mal
// escrita cae en el valor por defecto en vez de romper la página.
export const bookSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  authorId: z.uuid().optional().catch(undefined),
  genreId: z.uuid().optional().catch(undefined),
  sagaId: z.uuid().optional().catch(undefined),
  loaned: z.boolean().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

// Lo que se escribe en un enlace (`page` opcional; lo usa catalog-config.ts).
export type BookSearch = z.input<typeof bookSearchSchema>;
// Lo que recibe la página, ya validado (`page` siempre presente).
export type BookSearchParams = z.output<typeof bookSearchSchema>;

// Lo que no se escribe en la URL (`stripSearchParams`).
export const bookSearchDefaults = { page: 1 };

// Una tabla más corta que el resto de listados se recorre mejor.
export const BOOKS_PAGE_SIZE = 10;

// Un `q` vacío o solo de espacios no es una búsqueda: la API lo rechazaría (`min(1)`).
export function activeQuery(q: string | undefined): string | undefined {
  return q?.trim() === '' ? undefined : q;
}

// De la URL a la query de la API. `loaned: false` («disponibles») es un filtro, no un vacío.
export function toBookListQuery({
  q,
  authorId,
  genreId,
  sagaId,
  loaned,
  page,
}: BookSearchParams): BookListQuery {
  return {
    q: activeQuery(q),
    authorId,
    genreId,
    sagaId,
    loaned,
    ...toPageQuery(page, BOOKS_PAGE_SIZE),
  };
}

// Filtros del lateral activos (préstamo, autor, género, saga): el «(n)» del botón del móvil.
// `q` no cuenta: ya se ve en la caja de búsqueda.
export function sidebarFilterCount({
  loaned,
  authorId,
  genreId,
  sagaId,
}: Partial<BookSearchParams>): number {
  return [loaned, authorId, genreId, sagaId].filter((value) => value !== undefined).length;
}

// Algún filtro activo, la búsqueda incluida: decide qué estado vacío se enseña.
export function hasActiveFilters(search: BookSearchParams): boolean {
  return sidebarFilterCount(search) > 0 || activeQuery(search.q) !== undefined;
}
