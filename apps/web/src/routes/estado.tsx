import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';
import { HealthStatus } from '@/features/health/components/health-status';
import { healthQuery } from '@/features/health/queries';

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
    <main className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/estado" />
      <HealthStatus />
    </main>
  );
}
