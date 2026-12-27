import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import { toggleClassName } from './toggle';

// Botones sueltos con 6 px entre ellos, sin bordes compartidos; si no caben, pasan a otra línea.
// Con `type="single"`, pulsar el elegido lo deja en `''`: quien lo usa decide si lo acepta.
function ToggleGroup({ className, ...props }: ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={cn('flex flex-wrap gap-1.5', className)}
      {...props}
    />
  );
}

function ToggleGroupItem({
  className,
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(toggleClassName, className)}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
