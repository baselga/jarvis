import { ApiError } from '@jarvis/api-client';
import type { HealthResponse } from '@jarvis/schemas';
import { useQuery } from '@tanstack/react-query';

import { healthQuery } from '../queries';

export function HealthStatus() {
  const { data, error, isFetching, refetch } = useQuery(healthQuery);

  return (
    <div className="flex flex-col items-start gap-2">
      <p role="status">{describe(data, error)}</p>
      <button
        type="button"
        onClick={() => void refetch()}
        disabled={isFetching}
        className="rounded border px-3 py-1 disabled:opacity-50"
      >
        {isFetching ? 'comprobando…' : 'comprobar de nuevo'}
      </button>
    </div>
  );
}

function describe(data: HealthResponse | undefined, error: Error | null): string {
  // `/health` responde `503` cuando la API vive pero Postgres no.
  if (error instanceof ApiError && error.statusCode === 503) return 'api: ok · db: down';
  // Fallo de red, o `500`/`502`/`504` del proxy porque la API no contesta.
  if (error) {
    const detail = error instanceof ApiError ? error.statusCode : error.message;
    return `api: no responde (${detail})`;
  }
  return data ? `api: ok · db: ${data.db}` : 'comprobando…';
}
