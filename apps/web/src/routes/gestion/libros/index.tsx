import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';
import { bookSearchDefaults, bookSearchSchema } from '@/features/books/search';

// Provisional: la página llega en la tarea 9. Los search params ya son los buenos (los enlaces
// del catálogo filtran por autor, género o saga).
export const Route = createFileRoute('/gestion/libros/')({
  validateSearch: bookSearchSchema,
  search: { middlewares: [stripSearchParams(bookSearchDefaults)] },
  component: BooksPage,
});

function BooksPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/libros" />
      <p className="text-muted-foreground">llega en la tarea 9</p>
    </div>
  );
}
