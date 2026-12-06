import { cva, type VariantProps } from 'class-variance-authority';
import { type ReactNode, useId } from 'react';

import { cn } from '@/lib/utils';

// «Panel» de docs/diseno.md. El cuerpo no lleva relleno: cada uso pone el suyo
// (una lista con 12 px, un formulario con 16, una tabla pegada a los bordes).
const panelVariants = cva('flex min-w-0 flex-col border', {
  variants: {
    variant: {
      default: 'border-border bg-surface-muted',
      warning: 'border-warning bg-surface-muted',
      active: 'border-primary bg-surface',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export function Panel({
  title,
  aside,
  variant = 'default',
  className,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
} & VariantProps<typeof panelVariants>) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn(panelVariants({ variant, className }))}>
      <div className="flex flex-wrap justify-between gap-3 border-b px-3 py-1.5 text-xs text-muted-foreground">
        <h2 id={titleId}>{title}</h2>
        {aside && <div className={cn(variant === 'warning' && 'text-warning')}>{aside}</div>}
      </div>
      {children}
    </section>
  );
}
