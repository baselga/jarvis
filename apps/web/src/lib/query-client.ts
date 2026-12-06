import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { errorMessage, isApiError } from './errors';

const MAX_RETRIES = 2;

// Solo merece la pena reintentar lo pasajero: un `503` o un fallo de red
// (el `TypeError` de `fetch`, que no es `ApiError`). Un `404` no va a cambiar.
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  return !isApiError(error) || error.statusCode === 503;
}

// La vía única de errores (docs/datos.md, «Errores: una sola vía»).
// `onUnauthorized`: qué hacer ante un `401` (ir al login); lo da `redirectToLogin` de `router.tsx`.
// `retry`: los tests pasan `false` para ver un error al momento, sin esperar a los reintentos.
export function createQueryClient({
  onUnauthorized,
  retry = shouldRetry,
}: {
  onUnauthorized: () => void;
  retry?: false | typeof shouldRetry;
}) {
  return new QueryClient({
    queryCache: new QueryCache({
      // Los demás errores de consulta no avisan: llegan al `errorComponent` de la ruta.
      onError: (error, query) => {
        if (!isApiError(error, 401)) return;
        // El `401` de la primera carga de la sesión lo resuelve la guarda; al refrescarla, no.
        if (query.meta?.handles401 && query.state.data === undefined) return;
        onUnauthorized();
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (isApiError(error, 401)) {
          if (!mutation.meta?.handles401) onUnauthorized();
          return;
        }
        if (!mutation.meta?.handlesErrors) toast.error(errorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000, // no pedir otra vez lo que el loader o el preload acaban de traer
        refetchOnWindowFocus: true,
        retry,
      },
      mutations: { retry: false },
    },
  });
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { handles401?: boolean };
    mutationMeta: { handles401?: boolean; handlesErrors?: boolean };
  }
}
