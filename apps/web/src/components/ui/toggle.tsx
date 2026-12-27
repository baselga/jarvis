import { Toggle as TogglePrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// Botón `outline` de 44 px; pulsado (`data-[state=on]`), con relleno `primary`. Radix pone
// `aria-pressed`. Lo comparte `ToggleGroupItem`.
export const toggleClassName =
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center border border-border px-3.5 whitespace-nowrap text-foreground select-none not-disabled:hover:border-primary disabled:cursor-not-allowed disabled:opacity-50 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground';

function Toggle({ className, ...props }: ComponentProps<typeof TogglePrimitive.Root>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleClassName, className)}
      {...props}
    />
  );
}

export { Toggle };
