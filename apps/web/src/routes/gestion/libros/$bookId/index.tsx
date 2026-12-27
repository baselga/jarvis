import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';

// Provisional: la ficha del libro llega en la tarea 10.
export const Route = createFileRoute('/gestion/libros/$bookId/')({
  component: BookDetailPage,
});

function BookDetailPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/libros" />
      <p className="text-muted-foreground">ficha: llega en la tarea 10</p>
    </div>
  );
}
