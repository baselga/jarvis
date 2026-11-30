import { ApiError } from '@jarvis/api-client';
import { QueryClient } from '@tanstack/react-query';

const MAX_RETRIES = 2;

// Solo merece la pena reintentar lo pasajero: un `503` o un fallo de red
// (el `TypeError` de `fetch`, que no es `ApiError`). Un `404` no va a cambiar.
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  return !(error instanceof ApiError) || error.statusCode === 503;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000, // no pedir otra vez lo que el loader o el preload acaban de traer
        refetchOnWindowFocus: true,
        retry: shouldRetry,
      },
      mutations: { retry: false },
    },
  });
}
