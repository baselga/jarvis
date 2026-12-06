import type { QueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';

import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  return (
    <>
      <Outlet />
      {/* Aquí y no en main.tsx: `renderRoute()` monta el router, así que los tests también ven los avisos. */}
      <Toaster />
      {/* Los dos se quedan vacíos fuera de desarrollo (miran `NODE_ENV`). */}
      <ReactQueryDevtools buttonPosition="bottom-left" />
      <TanStackRouterDevtools position="bottom-right" />
    </>
  );
}

function NotFound() {
  return (
    <main className="flex flex-col items-start gap-5 px-4 py-4 md:px-7 md:py-5">
      <p>Esta página no existe.</p>
      <Button variant="outline" asChild>
        <Link to="/">volver al inicio</Link>
      </Button>
    </main>
  );
}
