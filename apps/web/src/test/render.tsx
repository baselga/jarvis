import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, type RenderResult } from '@testing-library/react';

import { createAppRouter } from '../router';

type AppRouter = ReturnType<typeof createAppRouter>;

// Renderiza la app entera en `path`, con un router y una caché nuevos por test.
// Sin reintentos: un error se ve al momento en vez de tras los reintentos.
// El tipo de retorno va escrito: inferido, arrastra tipos internos de Testing Library que tsc no sabe nombrar.
export function renderRoute(path: string): RenderResult & { router: AppRouter } {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [path] }));
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...result, router };
}
