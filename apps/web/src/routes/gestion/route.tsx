import { createFileRoute, Outlet, redirect, useMatches } from '@tanstack/react-router';

import { AppShell } from '@/components/layout/app-shell';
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

// El modo de la `StatusBar` sale del `staticData` de la coincidencia más profunda que lo tenga.
function GestionLayout() {
  const user = useSession();
  const logout = useLogout();
  const mode = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.mode)?.staticData.mode,
  });
  return (
    <AppShell
      user={user}
      mode={mode}
      onLogout={() => logout.mutate()}
      loggingOut={logout.isPending}
    >
      <Outlet />
    </AppShell>
  );
}
