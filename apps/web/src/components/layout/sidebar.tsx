import { createLink } from '@tanstack/react-router';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

// «Sidebar» de docs/diseno.md: lateral de 260 px con la ruta arriba («~/libros · filtros»).
// En el móvil pasa arriba, a todo el ancho, con el borde abajo en vez de a la derecha.
export function Sidebar({
  label,
  path,
  children,
}: {
  label: string;
  path: string;
  children: ReactNode;
}) {
  return (
    <aside
      aria-label={label}
      className="flex flex-col gap-3 border-b p-4 md:w-65 md:shrink-0 md:border-r md:border-b-0 md:p-5"
    >
      <p className="text-xs text-muted-foreground">{path}</p>
      {children}
    </aside>
  );
}

// Navegación de subsecciones (catálogo, lecturas): en columna; en el móvil, una fila que se desliza.
export function SidebarNav({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label}>
      <ul className="flex overflow-x-auto whitespace-nowrap md:flex-col">{children}</ul>
    </nav>
  );
}

// El router marca el enlace activo con `data-status="active"` y `aria-current="page"`.
// Contorno de foco por dentro: el desplazamiento del móvil recortaría el de fuera.
function SidebarAnchor({
  count,
  className,
  children,
  ...props
}: ComponentProps<'a'> & { count?: number }) {
  return (
    <li className="shrink-0">
      <a
        className={cn(
          'group flex min-h-11 items-center gap-3 px-3 focus-visible:-outline-offset-2 data-[status=active]:bg-primary data-[status=active]:text-primary-foreground data-[status=active]:focus-visible:outline-primary-foreground',
          className,
        )}
        {...props}
      >
        <span>
          <span aria-hidden="true" className="hidden group-data-[status=active]:inline">
            ▸{' '}
          </span>
          {children}
        </span>
        {count !== undefined && (
          <span className="ml-auto text-xs text-muted-foreground group-data-[status=active]:text-primary-foreground">
            {count}
          </span>
        )}
      </a>
    </li>
  );
}

// `createLink`: un `Link` del router con nuestro aspecto, que conserva `to`/`params`/`search` tipados.
export const SidebarLink = createLink(SidebarAnchor);
