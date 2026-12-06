import { Label as LabelPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// `required` solo pinta el « *»: a los lectores de pantalla ya se lo dice el `required` del campo.
// Sin `flex`: en un contenedor flex se perdería el espacio de « *».
function Label({
  className,
  required = false,
  children,
  ...props
}: ComponentProps<typeof LabelPrimitive.Root> & { required?: boolean }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'text-xs text-muted-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
      {required && <span aria-hidden="true"> *</span>}
    </LabelPrimitive.Root>
  );
}

export { Label };
