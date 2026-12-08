import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// «Table» de docs/diseno.md. La caja lleva el borde y desliza en horizontal; el ancho mínimo lo
// pone cada tabla en `className` (va al `<table>`), para que en el móvil se deslice en vez de apretarse.
function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="w-full overflow-x-auto border">
      <table data-slot="table" className={cn('w-full', className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return (
    <thead data-slot="table-header" className={cn('[&_tr]:border-solid', className)} {...props} />
  );
}

function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-b-0', className)}
      {...props}
    />
  );
}

// Filas separadas por un borde punteado; la cabecera, por uno continuo.
function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr data-slot="table-row" className={cn('border-b border-dotted', className)} {...props} />
  );
}

// El alto va en las celdas: en una tabla, el de la fila crece con ellas.
function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-8 px-3 text-left align-middle text-xs font-normal whitespace-nowrap text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td data-slot="table-cell" className={cn('h-11 px-3 align-middle', className)} {...props} />
  );
}

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
