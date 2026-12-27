import { useSuspenseQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { Sidebar } from '@/components/layout/sidebar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { CatalogKind } from '@/features/catalog/catalog-config';
import { cn } from '@/lib/utils';

import { type CatalogFilterField, catalogFilters, useSetBookFilters } from '../book-filters';
import { bookFilterOptionsQuery } from '../queries';
import { type BookSearchParams, sidebarFilterCount } from '../search';

type LoanedValue = 'all' | 'loaned' | 'available';

function toLoanedValue(loaned: boolean | undefined): LoanedValue {
  if (loaned === undefined) return 'all';
  return loaned ? 'loaned' : 'available';
}

export function BookFilters({ search }: { search: BookSearchParams }) {
  const setFilters = useSetBookFilters();
  // Interfaz local, no URL: desplegar los filtros en el móvil no se comparte ni se recarga.
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const count = sidebarFilterCount(search);

  return (
    <Sidebar label="Filtros" path="~/libros · filtros">
      <Button
        variant="outline"
        className="self-start md:hidden"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
      >
        filtros ({count}) <span aria-hidden="true">▾</span>
      </Button>
      <div id={contentId} className={cn('flex flex-col gap-5', !open && 'max-md:hidden')}>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs text-muted-foreground">préstamo</legend>
          <ToggleGroup
            type="single"
            value={toLoanedValue(search.loaned)}
            onValueChange={(value) => {
              // Pulsar el elegido lo deja en `''`: siempre hay uno elegido, así que no cambia nada.
              if (value === '') return;
              setFilters({ loaned: value === 'all' ? undefined : value === 'loaned' });
            }}
          >
            <ToggleGroupItem value="all">todos</ToggleGroupItem>
            <ToggleGroupItem value="loaned">prestados</ToggleGroupItem>
            <ToggleGroupItem value="available">disponibles</ToggleGroupItem>
          </ToggleGroup>
        </fieldset>
        {catalogFilters.map((filter) => (
          <CatalogFilterSelect
            key={filter.kind}
            {...filter}
            value={search[filter.field]}
            onChange={(id) => setFilters({ [filter.field]: id })}
          />
        ))}
        {count > 0 && (
          <Button
            variant="outline"
            className="w-full border-dashed"
            onClick={() =>
              setFilters({
                loaned: undefined,
                authorId: undefined,
                genreId: undefined,
                sagaId: undefined,
              })
            }
          >
            limpiar filtros
          </Button>
        )}
      </div>
    </Sidebar>
  );
}

function CatalogFilterSelect({
  kind,
  field,
  label,
  value,
  onChange,
}: {
  kind: CatalogKind;
  field: CatalogFilterField;
  label: string;
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}) {
  const id = useId();
  // Ya en caché por el loader de la ruta.
  const { data } = useSuspenseQuery(bookFilterOptionsQuery(kind));
  // Un id que no está entre las opciones: sin esta, el `<select>` se quedaría en blanco.
  const unknown = value !== undefined && !data.items.some((item) => item.id === value);

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        name={field}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="">cualquiera</option>
        {unknown && <option value={value}>desconocido</option>}
        {data.items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
