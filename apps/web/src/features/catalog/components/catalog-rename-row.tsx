import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TableCell, TableRow } from '@/components/ui/table';
import { errorMessage, isApiError } from '@/lib/errors';

import { catalogConfig, type CatalogKind } from '../catalog-config';
import type { CatalogNameFormInput, CatalogNameFormOutput } from '../catalog-name-form';
import { type CatalogItem, useRenameCatalogItem } from '../queries';

// «Edición en la fila» de docs/diseno.md: la fila se cambia por el formulario de renombrar.
// Esc o «cancelar» la cierran sin guardar. Los errores (también el `409`) van debajo, dentro
// de la fila: al lado del campo no hay sitio.
export function CatalogRenameRow({
  kind,
  item,
  colSpan,
  onClose,
}: {
  kind: CatalogKind;
  item: CatalogItem;
  colSpan: number;
  onClose: () => void;
}) {
  const config = catalogConfig[kind];
  const id = useId();
  const renameItem = useRenameCatalogItem(kind);
  const form = useForm<CatalogNameFormInput, unknown, CatalogNameFormOutput>({
    resolver: zodResolver(config.formSchema),
    defaultValues: { name: item.name },
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    form.setFocus('name');
  }, [form]);

  const onSubmit = form.handleSubmit(async ({ name }) => {
    // Sin cambios (ya recortado), no hay nada que pedir.
    if (name === item.name) {
      onClose();
      return;
    }
    let renamed: CatalogItem;
    try {
      renamed = await renameItem.mutateAsync({ id: item.id, name });
    } catch (error) {
      if (isApiError(error, 400) || isApiError(error, 409)) {
        form.setError('root.server', { message: error.message });
      } else if (!isApiError(error, 401)) {
        toast.error(errorMessage(error));
      }
      return;
    }
    toast.success(config.renamed(renamed.name));
    onClose();
  });

  return (
    <TableRow className="bg-surface outline -outline-offset-1 outline-primary">
      <TableCell colSpan={colSpan} className="py-2">
        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              onClose();
            }
          }}
          className="flex flex-col gap-1"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor={id}>renombrar</Label>
            <Input
              id={id}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${id}-error` : undefined}
              className="min-w-40 flex-1"
              {...form.register('name')}
            />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'guardando…' : 'guardar ⏎'}
            </Button>
            <Button variant="outline" onClick={onClose}>
              cancelar
            </Button>
          </div>
          {errors.name && (
            <p id={`${id}-error`} className="text-xs text-destructive">
              {errors.name.message}
            </p>
          )}
          {errors.root?.server && (
            <p role="alert" className="border border-destructive px-3 py-2 text-destructive">
              {errors.root.server.message}
            </p>
          )}
        </form>
      </TableCell>
    </TableRow>
  );
}
