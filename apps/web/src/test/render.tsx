import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, type RenderResult } from '@testing-library/react';

import { createQueryClient } from '@/lib/query-client';
import { type AppRouter, createAppRouter, redirectToLogin } from '@/router';

// Renderiza la app entera en `path`, con un router y una caché nuevos por test y la misma vía
// de errores que la app. Sin reintentos: un error se ve al momento en vez de tras los reintentos.
// El `queryClient` queda en `router.options.context.queryClient`.
// El tipo de retorno va escrito: inferido, arrastra tipos internos de Testing Library que tsc no sabe nombrar.
export function renderRoute(path: string): RenderResult & { router: AppRouter } {
  const queryClient = createQueryClient({
    onUnauthorized: () => redirectToLogin(router),
    retry: false,
  });
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [path] }));
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...result, router };
}
