import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';

// Provisional: el formulario de edición (y su guarda por rol) llega en la tarea 12.
export const Route = createFileRoute('/gestion/libros/$bookId/editar')({
  component: EditBookPage,
});

function EditBookPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/libros" />
      <p className="text-muted-foreground">llega en la tarea 12</p>
    </div>
  );
}
