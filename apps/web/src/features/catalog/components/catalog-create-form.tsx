import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage, isApiError } from '@/lib/errors';

import { catalogConfig, type CatalogKind } from '../catalog-config';
import type { CatalogNameFormInput, CatalogNameFormOutput } from '../catalog-name-form';
import { useCreateCatalogItem } from '../queries';

// «+ nuevo autor…»: campo con borde discontinuo y «crear ⏎» al lado. La etiqueta oculta es el
// mismo texto sin «+» ni «…».
export function CatalogCreateForm({ kind }: { kind: CatalogKind }) {
  const config = catalogConfig[kind];
  const id = useId();
  const createItem = useCreateCatalogItem(kind);
  const form = useForm<CatalogNameFormInput, unknown, CatalogNameFormOutput>({
    resolver: zodResolver(config.formSchema),
    defaultValues: { name: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    let name: string;
    try {
      ({ name } = await createItem.mutateAsync(values));
    } catch (error) {
      if (isApiError(error, 400) || isApiError(error, 409)) {
        form.setError('root.server', { message: error.message });
      } else if (!isApiError(error, 401)) {
        toast.error(errorMessage(error));
      }
      return;
    }
    form.reset();
    toast.success(config.created(name));
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex min-w-60 flex-1 flex-col gap-1"
    >
      <div className="flex gap-2">
        <Label htmlFor={id} className="sr-only">
          {config.createPlaceholder.replace(/^\+ /, '').replace(/…$/, '')}
        </Label>
        <Input
          id={id}
          placeholder={config.createPlaceholder}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${id}-error` : undefined}
          className="border-dashed"
          {...form.register('name')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'creando…' : 'crear ⏎'}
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
  );
}
