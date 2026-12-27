import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { BooksPage } from '@/features/books/components/books-page';
import { bookFilterOptionsQuery, bookQueries } from '@/features/books/queries';
import { bookSearchDefaults, bookSearchSchema, toBookListQuery } from '@/features/books/search';
import { catalogKinds } from '@/features/catalog/catalog-config';

export const Route = createFileRoute('/gestion/libros/')({
  validateSearch: bookSearchSchema,
  search: { middlewares: [stripSearchParams(bookSearchDefaults)] },
  loaderDeps: ({ search }) => toBookListQuery(search),
  // El listado y las opciones de los desplegables (autor, género, saga), en paralelo: la página
  // sale entera, sin estados de carga parciales.
  loader: ({ context: { queryClient }, deps }) =>
    Promise.all([
      queryClient.ensureQueryData(bookQueries.list(deps)),
      ...catalogKinds.map((kind) => queryClient.ensureQueryData(bookFilterOptionsQuery(kind))),
    ]),
  component: BooksRoute,
});

function BooksRoute() {
  return <BooksPage search={Route.useSearch()} />;
}
