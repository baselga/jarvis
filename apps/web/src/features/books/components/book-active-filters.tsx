import { useSuspenseQuery } from '@tanstack/react-query';

import { FilterChip } from '@/components/filter-chip';
import type { CatalogKind } from '@/features/catalog/catalog-config';

import { catalogFilters, catalogOptionName, useSetBookFilters } from '../book-filters';
import { bookFilterOptionsQuery } from '../queries';
import { activeQuery, type BookSearchParams, hasActiveFilters } from '../search';

// Chips de lo activo, búsqueda incluida. Quitar uno borra su parámetro y vuelve a la página 1.
export function BookActiveFilters({ search }: { search: BookSearchParams }) {
  const setFilters = useSetBookFilters();
  if (!hasActiveFilters(search)) return null;

  const q = activeQuery(search.q);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">activos:</span>
      {q !== undefined && (
        <FilterChip removeLabel="Quitar búsqueda" onRemove={() => setFilters({ q: undefined })}>
          búsqueda: {q}
        </FilterChip>
      )}
      {search.loaned !== undefined && (
        <FilterChip
          removeLabel="Quitar préstamo"
          onRemove={() => setFilters({ loaned: undefined })}
        >
          {search.loaned ? 'prestados' : 'disponibles'}
        </FilterChip>
      )}
      {catalogFilters.map(({ kind, field, label }) => {
        const id = search[field];
        return (
          id !== undefined && (
            <CatalogChip
              key={kind}
              kind={kind}
              id={id}
              label={label}
              onRemove={() => setFilters({ [field]: undefined })}
            />
          )
        );
      })}
    </div>
  );
}

function CatalogChip({
  kind,
  id,
  label,
  onRemove,
}: {
  kind: CatalogKind;
  id: string;
  label: string;
  onRemove: () => void;
}) {
  // Ya en caché por el loader de la ruta: el nombre sale sin estado de carga.
  const { data } = useSuspenseQuery(bookFilterOptionsQuery(kind));
  return (
    <FilterChip removeLabel={`Quitar ${label}`} onRemove={onRemove}>
      {label}: {catalogOptionName(data.items, id)}
    </FilterChip>
  );
}
