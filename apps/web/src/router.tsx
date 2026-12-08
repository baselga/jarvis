import type { QueryClient } from '@tanstack/react-query';
import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { RouteError } from './components/route-error';
import { routeTree } from './routeTree.gen';

// Factoría: los tests crean un router nuevo con su propio `queryClient` y su historial en memoria.
export function createAppRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: 'intent',
    // Cada preload pasa por el loader; quien decide si pedir es el `staleTime` de Query.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteError,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

// El `onUnauthorized` del `queryClient` (lo usan `main.tsx` y `renderRoute()`): vaciar la caché
// e ir al login, volviendo luego a donde estabas. Ya en `/login` no hace nada: con la sesión
// caducada, varias consultas pueden dar `401` a la vez y el `redirect` quedaría anidado.
export function redirectToLogin(router: AppRouter) {
  const { location } = router.state;
  if (location.pathname === '/login') return;
  router.options.context.queryClient.clear();
  void router.navigate({ to: '/login', search: { redirect: location.href } });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }
  // Datos fijos de cada ruta; `mode` es el modo de la `StatusBar` (gana la coincidencia más profunda).
  interface StaticDataRouteOption {
    mode?: string;
  }
}
