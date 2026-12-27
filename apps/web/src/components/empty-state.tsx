import { createLink } from '@tanstack/react-router';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

// «Estado vacío» de docs/diseno.md: nota con borde discontinuo, con el texto y, si hay, una
// acción (crear, «quitar búsqueda»…).
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border border-dashed px-4 py-3">
      <p>{children}</p>
      {action}
    </div>
  );
}

function EmptyStateAnchor({ className, ...props }: ComponentProps<'a'>) {
  return (
    <a
      className={cn('text-primary underline underline-offset-4 hover:text-strong', className)}
      {...props}
    />
  );
}

// La acción de enlace de un `EmptyState` («quitar filtros», «ir a la primera»). Con
// `createLink`, como `SidebarLink`: conserva `to`/`params`/`search` tipados.
export const EmptyStateLink = createLink(EmptyStateAnchor);
