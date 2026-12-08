import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { CatalogPage } from '@/features/catalog/components/catalog-page';
import { catalogQueries } from '@/features/catalog/queries';
import {
  catalogSearchDefaults,
  catalogSearchSchema,
  toCatalogListQuery,
} from '@/features/catalog/search';

export const Route = createFileRoute('/gestion/catalogo/generos')({
  validateSearch: catalogSearchSchema,
  search: { middlewares: [stripSearchParams(catalogSearchDefaults)] },
  loaderDeps: ({ search }) => toCatalogListQuery(search),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(catalogQueries.list('genres', deps)),
  component: GenresPage,
});

function GenresPage() {
  return <CatalogPage kind="genres" search={Route.useSearch()} />;
}
