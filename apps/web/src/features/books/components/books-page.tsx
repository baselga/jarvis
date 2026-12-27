import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { EmptyState, EmptyStateLink } from '@/components/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Pagination } from '@/components/pagination';
import { SearchBox } from '@/components/search-box';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/session/queries';
import { can } from '@/lib/permissions';

import { bookQueries } from '../queries';
import {
  BOOKS_PAGE_SIZE,
  type BookSearchParams,
  hasActiveFilters,
  toBookListQuery,
} from '../search';
import { BookActiveFilters } from './book-active-filters';
import { BookFilters } from './book-filters';
import { BookTable } from './book-table';

function NewBookButton() {
  return (
    <Button variant="create" asChild>
      <Link to="/gestion/libros/nuevo">+ nuevo libro</Link>
    </Button>
  );
}

// Listado de libros. Los datos ya están en caché por el loader de la ruta; filtros y página
// viven en la URL.
export function BooksPage({ search }: { search: BookSearchParams }) {
  const user = useSession();
  const canWrite = can(user.role, 'library:write');
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(bookQueries.list(toBookListQuery(search)));

  // Estable entre renders: `SearchBox` reinicia su espera si cambia.
  const onSearch = useCallback(
    (q: string | undefined) =>
      void navigate({
        to: '.',
        search: (prev) => ({ ...prev, q, page: undefined }),
        replace: true,
      }),
    [navigate],
  );

  let content;
  if (data.books.length > 0) {
    content = <BookTable books={data.books} canWrite={canWrite} />;
  } else if (data.total > 0) {
    // Una `page` de más en la URL.
    content = (
      <EmptyState
        action={
          <EmptyStateLink to="." search={(prev) => ({ ...prev, page: undefined })}>
            ir a la primera
          </EmptyStateLink>
        }
      >
        Esta página está vacía.
      </EmptyState>
    );
  } else if (hasActiveFilters(search)) {
    content = (
      <EmptyState
        action={
          // Quita todo, `q` y `page` incluidos.
          <EmptyStateLink to="." search={{}}>
            quitar filtros
          </EmptyStateLink>
        }
      >
        Ningún libro cumple estos filtros.
      </EmptyState>
    );
  } else {
    content = <EmptyState action={canWrite && <NewBookButton />}>Aún no hay libros.</EmptyState>;
  }

  return (
    <div className="flex grow flex-col md:flex-row">
      <BookFilters search={search} />
      <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 py-4 md:gap-5 md:px-7 md:py-5">
        <PageHeader title="~/libros" actions={canWrite && <NewBookButton />} />
        <SearchBox value={search.q} onSearch={onSearch} placeholder="título o autor" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BookActiveFilters search={search} />
          <p className="ml-auto text-xs text-muted-foreground">
            {data.total === 1 ? '1 libro' : `${data.total} libros`}
            {data.books.length > 0 && <span className="md:hidden"> · desliza la tabla →</span>}
          </p>
        </div>
        {content}
        <Pagination page={search.page} total={data.total} pageSize={BOOKS_PAGE_SIZE} />
      </div>
    </div>
  );
}
