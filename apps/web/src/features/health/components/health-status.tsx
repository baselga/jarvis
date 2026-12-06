import { ApiError } from '@jarvis/api-client';
import type { HealthResponse } from '@jarvis/schemas';
import { useQuery } from '@tanstack/react-query';

import { Panel } from '@/components/layout/panel';
import { Button } from '@/components/ui/button';

import { healthQuery } from '../queries';

export function HealthStatus() {
  const { data, error, isFetching, refetch } = useQuery(healthQuery);

  return (
    <Panel title="api" className="max-w-xl">
      <div className="flex flex-col items-start gap-3 p-4">
        <p role="status">{describe(data, error)}</p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? 'comprobando…' : 'comprobar de nuevo'}
        </Button>
      </div>
    </Panel>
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
