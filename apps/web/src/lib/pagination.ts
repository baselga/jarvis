// La página vive en la URL (`page`, desde 1) y se traduce a `limit`/`offset` justo antes de pedir.
// La comparten todos los listados (catálogo, libros, lecturas).

export const PAGE_SIZE = 50; // el valor por defecto de la API

// `pageSize`, para el listado que pagine distinto (el catálogo, de 10 en 10; los libros, también).
export function toPageQuery(page: number, pageSize = PAGE_SIZE): { limit: number; offset: number } {
  return { limit: pageSize, offset: (page - 1) * pageSize };
}

// Números que enseña `Pagination`: con 7 páginas o menos, todas; con más, la primera, la última
// y la actual ±1, con «…» en cada hueco (nunca entre dos páginas seguidas).
export function pageItems(current: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages = [...new Set([1, current - 1, current, current + 1, totalPages])]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  return pages.flatMap((page, i) => (i > 0 && page - pages[i - 1]! > 1 ? ['…', page] : [page]));
}
