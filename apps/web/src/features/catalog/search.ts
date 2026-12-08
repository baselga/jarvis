import { z } from 'zod';

import { toPageQuery } from '@/lib/pagination';

import type { CatalogListQuery } from './queries';

// Search params de los tres listados del catálogo (autores, géneros y sagas).
export const catalogSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

export type CatalogSearch = z.output<typeof catalogSearchSchema>;

// Lo que no se escribe en la URL (`stripSearchParams`).
export const catalogSearchDefaults = { page: 1 };

// Páginas más cortas que el resto de listados: son solo nombres.
export const CATALOG_PAGE_SIZE = 10;

// De la URL a la query de la API. Un `q` vacío o solo de espacios no es una búsqueda: la API lo
// rechazaría (`min(1)`).
export function toCatalogListQuery({ q, page }: CatalogSearch): CatalogListQuery {
  return { q: q?.trim() === '' ? undefined : q, ...toPageQuery(page, CATALOG_PAGE_SIZE) };
}
