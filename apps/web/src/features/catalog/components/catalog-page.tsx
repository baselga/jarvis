import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Pagination } from '@/components/pagination';
import { SearchBox } from '@/components/search-box';
import { useSession } from '@/features/session/queries';
import { can } from '@/lib/permissions';

import { catalogConfig, type CatalogKind } from '../catalog-config';
import { type CatalogItem, catalogQueries, useDeleteCatalogItem } from '../queries';
import { CATALOG_PAGE_SIZE, type CatalogSearch, toCatalogListQuery } from '../search';
import { CatalogCreateForm } from './catalog-create-form';
import { CatalogTable } from './catalog-table';

const emptyLinkClassName = 'text-primary underline underline-offset-4 hover:text-strong';

// Pantalla genérica de autores, géneros y sagas. La página es la dueña de la fila en edición
// (una a la vez) y del elemento a borrar; los datos ya están en caché por el loader de la ruta.
export function CatalogPage({ kind, search }: { kind: CatalogKind; search: CatalogSearch }) {
  const config = catalogConfig[kind];
  const user = useSession();
  const canWrite = can(user.role, 'library:write');
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(catalogQueries.list(kind, toCatalogListQuery(search)));
  const deleteItem = useDeleteCatalogItem(kind);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CatalogItem | null>(null);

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

  async function confirmDelete(item: CatalogItem) {
    await deleteItem.mutateAsync(item.id);
    toast.success(config.deleted(item.name));
    // Sin filas en esta página, a la anterior (sin dejar un paso atrás a una página vacía).
    if (data.items.length === 1 && search.page > 1) {
      await navigate({
        to: '.',
        search: (prev) => ({ ...prev, page: search.page - 1 }),
        replace: true,
      });
    }
  }

  let content;
  if (data.items.length > 0) {
    content = (
      <CatalogTable
        kind={kind}
        items={data.items}
        canWrite={canWrite}
        editingId={editingId}
        onEdit={setEditingId}
        onCancelEdit={() => setEditingId(null)}
        onDelete={setDeleting}
      />
    );
  } else if (data.total > 0) {
    // Una `page` de más en la URL.
    content = (
      <EmptyState
        action={
          <Link
            to="."
            search={(prev) => ({ ...prev, page: undefined })}
            className={emptyLinkClassName}
          >
            ir a la primera
          </Link>
        }
      >
        Esta página está vacía.
      </EmptyState>
    );
  } else if (search.q) {
    content = (
      <EmptyState
        action={
          <Link
            to="."
            search={(prev) => ({ ...prev, q: undefined, page: undefined })}
            className={emptyLinkClassName}
          >
            quitar búsqueda
          </Link>
        }
      >
        {config.noMatch(search.q)}
      </EmptyState>
    );
  } else {
    content = <EmptyState>{config.empty}</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title={config.title} />
      <div className="flex flex-wrap items-start gap-3">
        <SearchBox value={search.q} onSearch={onSearch} className="min-w-60 flex-1" />
        {canWrite && <CatalogCreateForm kind={kind} />}
      </div>
      {content}
      <Pagination page={search.page} total={data.total} pageSize={CATALOG_PAGE_SIZE} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`¿borrar «${deleting?.name ?? ''}»?`}
        onConfirm={() => (deleting ? confirmDelete(deleting) : Promise.resolve())}
      >
        No se puede deshacer.
      </ConfirmDialog>
    </div>
  );
}
