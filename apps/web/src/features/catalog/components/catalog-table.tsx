import { Link } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { catalogConfig, type CatalogKind } from '../catalog-config';
import type { CatalogItem } from '../queries';
import { CatalogRenameRow } from './catalog-rename-row';

// Cada nombre abre `~/libros` filtrado por él. Las acciones, solo con `canWrite`; en el móvil se
// conservan (el catálogo no tiene ficha desde la que editar). Qué fila se edita lo decide la página.
// Al cerrar la fila de renombrar, el foco vuelve a su «renombrar», como al cerrar un diálogo.
export function CatalogTable({
  kind,
  items,
  canWrite,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
}: {
  kind: CatalogKind;
  items: CatalogItem[];
  canWrite: boolean;
  editingId: string | null;
  onEdit: (id: string) => void;
  onCancelEdit: () => void;
  onDelete: (item: CatalogItem) => void;
}) {
  const config = catalogConfig[kind];
  const columns = canWrite ? 2 : 1;
  // La fila que se acaba de cerrar: su «renombrar» se enfoca al montarse. Se olvida tras ese
  // render, por si la fila ya no está (renombrada a otra página) y aparece más tarde.
  const returnFocusId = useRef<string | null>(null);
  useEffect(() => {
    returnFocusId.current = null;
  });

  return (
    <Table className="min-w-90">
      <TableHeader>
        <TableRow>
          <TableHead>nombre</TableHead>
          {canWrite && <TableHead className="w-px">acciones</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) =>
          item.id === editingId ? (
            <CatalogRenameRow
              key={item.id}
              kind={kind}
              item={item}
              colSpan={columns}
              onClose={() => {
                returnFocusId.current = item.id;
                onCancelEdit();
              }}
            />
          ) : (
            <TableRow key={item.id}>
              <TableCell>
                <Link
                  to="/gestion/libros"
                  search={config.bookSearch(item.id)}
                  className="inline-flex min-h-11 items-center text-strong hover:text-primary"
                >
                  {item.name}
                </Link>
              </TableCell>
              {canWrite && (
                <TableCell className="whitespace-nowrap">
                  <div className="flex gap-4">
                    <Button
                      ref={(button) => {
                        if (button && returnFocusId.current === item.id) button.focus();
                      }}
                      variant="link"
                      onClick={() => onEdit(item.id)}
                    >
                      renombrar
                    </Button>
                    <Button variant="link" onClick={() => onDelete(item)}>
                      borrar
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ),
        )}
      </TableBody>
    </Table>
  );
}
