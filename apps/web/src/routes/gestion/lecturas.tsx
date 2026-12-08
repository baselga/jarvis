import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';

// Provisional: la página llega en la tarea 14.
export const Route = createFileRoute('/gestion/lecturas')({
  staticData: { mode: 'lecturas' },
  component: ReadingsPage,
});

function ReadingsPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/lecturas" />
      <p className="text-muted-foreground">llega en la tarea 14</p>
    </div>
  );
}
