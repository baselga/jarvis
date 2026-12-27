import { useNavigate } from '@tanstack/react-router';

import type { CatalogKind } from '@/features/catalog/catalog-config';

import type { BookSearch } from './search';

// Configuración de los filtros de libros, compartida por `BookFilters` (lateral) y
// `BookActiveFilters` (chips). Sin JSX: los archivos de componentes solo exportan componentes.

// Los filtros del lateral: lo que cambian en la URL.
type SidebarFilters = Pick<BookSearch, 'loaned' | 'authorId' | 'genreId' | 'sagaId'>;
export type CatalogFilterField = 'authorId' | 'genreId' | 'sagaId';

// Autor, género y saga: el desplegable y el chip de cada uno.
export const catalogFilters: readonly {
  kind: CatalogKind;
  field: CatalogFilterField;
  label: string;
}[] = [
  { kind: 'authors', field: 'authorId', label: 'autor' },
  { kind: 'genres', field: 'genreId', label: 'género' },
  { kind: 'sagas', field: 'sagaId', label: 'saga' },
];

// Nombre de un id del catálogo. Si no está entre las opciones (no existe o queda más allá de las
// 200 que se piden), «desconocido».
export function catalogOptionName(items: { id: string; name: string }[], id: string): string {
  return items.find((item) => item.id === id)?.name ?? 'desconocido';
}

// Navegar con otros filtros: cada cambio es un paso del historial (sin `replace`) y vuelve a la
// página 1.
export function useSetBookFilters() {
  const navigate = useNavigate();
  return (filters: SidebarFilters & Pick<BookSearch, 'q'>) =>
    void navigate({ to: '.', search: (prev) => ({ ...prev, ...filters, page: undefined }) });
}
