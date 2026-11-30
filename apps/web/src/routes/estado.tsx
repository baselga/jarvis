import { createFileRoute } from '@tanstack/react-router';

import { HealthStatus } from '../features/health/components/health-status';
import { healthQuery } from '../features/health/queries';

// Diagnóstico, sin sesión (`/health` es público).
export const Route = createFileRoute('/estado')({
  // Sin `await`: lanza la petición y la página pinta sus propios estados (cargando, caída).
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(healthQuery);
  },
  component: EstadoPage,
});

function EstadoPage() {
  return (
    <main className="p-6">
      <h1 className="mb-4 text-xl font-semibold">Estado</h1>
      <HealthStatus />
    </main>
  );
}
