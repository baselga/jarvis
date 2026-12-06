import { createFileRoute } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';

// Provisional: el listado llega en la tarea 9.
export const Route = createFileRoute('/gestion/libros/')({
  component: BooksPage,
});

function BooksPage() {
  return (
    <main className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/libros" />
      <p className="text-muted-foreground">llega en la tarea 9</p>
    </main>
  );
}
