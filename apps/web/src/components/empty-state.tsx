import type { ReactNode } from 'react';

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
