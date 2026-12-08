import type { AuthUser } from '@jarvis/schemas';
import { Link, type LinkProps } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type Action, can } from '@/lib/permissions';

// «TopNav» de docs/diseno.md: marca, pestañas estilo tmux según el rol y menú de sesión.
// Presentacional: el usuario y el logout llegan por props (los pone el layout de `/gestion`).
// En el móvil, dos filas: marca y menú arriba; las pestañas debajo, con desplazamiento horizontal.

const tabs: { to: LinkProps['to']; label: string; action?: Action }[] = [
  { to: '/gestion/libros', label: 'libros' },
  { to: '/gestion/catalogo', label: 'catálogo' },
  { to: '/gestion/lecturas', label: 'lecturas' },
  { to: '/gestion/usuarios', label: 'usuarios', action: 'users:manage' },
];

// El contorno de foco por defecto es `primary`, invisible sobre la barra: aquí va en
// `primary-foreground` (y en `primary` sobre la pestaña actual), por dentro porque el
// desplazamiento horizontal de las pestañas recortaría el de fuera. La actual se pinta con
// `data-status="active"`, que pone el router: su selector pesa más que el del contorno base.
const tabClassName =
  'flex min-h-11 items-center px-3 focus-visible:outline-primary-foreground focus-visible:-outline-offset-2 data-[status=active]:bg-primary-foreground data-[status=active]:font-bold data-[status=active]:text-strong data-[status=active]:focus-visible:outline-primary';

export function TopNav({
  user,
  onLogout,
  loggingOut = false,
}: {
  user: Pick<AuthUser, 'name' | 'role'>;
  onLogout: () => void;
  loggingOut?: boolean;
}) {
  const visibleTabs = tabs.filter((tab) => !tab.action || can(user.role, tab.action));

  return (
    <header className="flex flex-wrap items-center bg-primary text-primary-foreground md:flex-nowrap">
      <span className="flex min-h-11 items-center px-4 font-bold">[jarvis]</span>
      <nav
        aria-label="Secciones"
        className="order-last w-full overflow-x-auto border-t border-nav-divider md:order-none md:w-auto md:border-t-0"
      >
        <ul className="flex whitespace-nowrap">
          {visibleTabs.map((tab, index) => (
            <li key={tab.label}>
              <Link to={tab.to} className={tabClassName}>
                {({ isActive }) => (
                  <>
                    {index + 1}:{tab.label}
                    {/* Solo visual: la actual ya se anuncia con `aria-current`. */}
                    {isActive && <span aria-hidden="true">*</span>}
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ml-auto px-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="border-primary-foreground text-primary-foreground focus-visible:outline-primary-foreground not-disabled:hover:border-primary-foreground not-disabled:hover:bg-primary-foreground not-disabled:hover:text-strong data-[state=open]:bg-primary-foreground data-[state=open]:text-strong"
            >
              <span>
                <span className="hidden md:inline">sesión: </span>
                {user.name}
              </span>
              <span aria-hidden="true">▾</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {can(user.role, 'account:edit') && (
              <DropdownMenuItem asChild>
                <Link to="/gestion/cuenta">mi cuenta</Link>
              </DropdownMenuItem>
            )}
            {/* Sin cerrar el menú: se ve «saliendo…» y, si falla, sigue a mano. */}
            <DropdownMenuItem
              disabled={loggingOut}
              onSelect={(event) => {
                event.preventDefault();
                onLogout();
              }}
            >
              {loggingOut ? 'saliendo…' : 'salir'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
