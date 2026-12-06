import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// Variantes de docs/diseno.md. Un solo tamaño (44 px): si una tarea necesita otro, lo añade.
// `not-disabled:hover:` en vez de `pointer-events-none`: así el deshabilitado enseña su cursor.
// `type="button"` por defecto (al revés que HTML): dentro de un `<form>` solo envía el que lleva `type="submit"`.
const buttonVariants = cva(
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 border border-transparent px-4 whitespace-nowrap select-none disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'border-primary bg-primary font-bold text-primary-foreground not-disabled:hover:bg-primary/85',
        outline: 'border-border text-foreground not-disabled:hover:border-primary',
        create: 'border-dashed border-border text-primary not-disabled:hover:border-primary',
        destructive:
          'border-destructive bg-destructive text-primary-foreground not-disabled:hover:bg-destructive/85',
        link: 'px-0 text-primary underline underline-offset-4 not-disabled:hover:text-strong',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  asChild = false,
  type,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      type={asChild ? type : (type ?? 'button')}
      data-variant={variant}
      className={cn(buttonVariants({ variant, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
