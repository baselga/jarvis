import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { CatalogPage } from '@/features/catalog/components/catalog-page';
import { catalogQueries } from '@/features/catalog/queries';
import {
  catalogSearchDefaults,
  catalogSearchSchema,
  toCatalogListQuery,
} from '@/features/catalog/search';

export const Route = createFileRoute('/gestion/catalogo/autores')({
  validateSearch: catalogSearchSchema,
  search: { middlewares: [stripSearchParams(catalogSearchDefaults)] },
  loaderDeps: ({ search }) => toCatalogListQuery(search),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(catalogQueries.list('authors', deps)),
  component: AuthorsPage,
});

function AuthorsPage() {
  return <CatalogPage kind="authors" search={Route.useSearch()} />;
}
