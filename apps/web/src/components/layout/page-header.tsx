import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// «PageHeader» de docs/diseno.md: `page` para las pantallas normales; `hero`, para el login
// y la ficha de un libro.
const titleSizes = {
  page: 'text-[32px] md:text-[36px]',
  hero: 'text-[40px] md:text-[44px]',
};

export function PageHeader({
  title,
  context,
  actions,
  size = 'page',
}: {
  title: string;
  context?: ReactNode;
  actions?: ReactNode;
  size?: 'page' | 'hero';
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className={cn('font-display leading-none text-strong', titleSizes[size])}>{title}</h1>
        {context && <div className="text-xs text-muted-foreground">{context}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
