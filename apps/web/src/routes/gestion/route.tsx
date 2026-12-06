import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import { sessionQuery, useLogout, useSession } from '@/features/session/queries';
import { isApiError } from '@/lib/errors';

// Sin sesión no se entra: `401` → login, y tras entrar se vuelve aquí (`redirect`).
export const Route = createFileRoute('/gestion')({
  beforeLoad: async ({ context, location }) => {
    try {
      const { user } = await context.queryClient.ensureQueryData(sessionQuery);
      return { user };
    } catch (error) {
      if (isApiError(error, 401)) {
        throw redirect({ to: '/login', search: { redirect: location.href } });
      }
      throw error;
    }
  },
  component: GestionLayout,
});

// Provisional: lo sustituye `AppShell` en la tarea 7.
function GestionLayout() {
  const user = useSession();
  const logout = useLogout();
  return (
    <>
      <div className="flex items-center justify-end gap-3 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span>
          {user.name} · {user.role}
        </span>
        <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>
          {logout.isPending ? 'saliendo…' : 'salir'}
        </Button>
      </div>
      <Outlet />
    </>
  );
}
