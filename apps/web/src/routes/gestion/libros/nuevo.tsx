import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';

// Provisional: el formulario de alta (y su guarda por rol) llega en la tarea 12.
export const Route = createFileRoute('/gestion/libros/nuevo')({
  component: NewBookPage,
});

function NewBookPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/libros/nuevo" />
      <p className="text-muted-foreground">llega en la tarea 12</p>
    </div>
  );
}
