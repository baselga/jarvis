import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { PAGE_SIZE, pageItems } from '@/lib/pagination';

const itemClassName = 'flex min-h-11 min-w-11 items-center justify-center px-2';

// «Pagination» de docs/diseno.md. Cambiar de página es navegar: cada página es un `<Link>` que
// conserva el resto de la URL (la 1 se escribe sin `page`). En el móvil, «‹ · actual · ›»:
// los textos «anterior»/«siguiente» se esconden a la vista pero siguen en el nombre accesible.
export function Pagination({
  page,
  total,
  pageSize = PAGE_SIZE,
}: {
  page: number;
  total: number;
  pageSize?: number;
}) {
  if (total === 0) return null;

  const totalPages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  // Una `page` de más en la URL no tiene rango que enseñar.
  const range = from <= total && (
    <p className="ml-auto text-xs text-muted-foreground">
      {from}–{to} de {total}
    </p>
  );

  if (totalPages === 1) return <div className="flex">{range}</div>;

  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center gap-3">
      <ul className="flex items-center">
        <li>
          {page > 1 ? (
            <PageLink page={page - 1}>
              ‹<span className="max-md:sr-only"> anterior</span>
            </PageLink>
          ) : (
            <span className={`${itemClassName} text-muted-foreground`}>
              ‹<span className="max-md:sr-only"> anterior</span>
            </span>
          )}
        </li>
        {pageItems(page, totalPages).map((item, i) =>
          item === page ? (
            <li key={item} className="flex items-center">
              <span aria-hidden="true" className="px-1 text-muted-foreground md:hidden">
                ·
              </span>
              <span
                aria-current="page"
                className={`${itemClassName} bg-primary font-bold text-primary-foreground`}
              >
                {item}
              </span>
              <span aria-hidden="true" className="px-1 text-muted-foreground md:hidden">
                ·
              </span>
            </li>
          ) : (
            <li key={item === '…' ? `gap-${i}` : item} className="max-md:hidden">
              {item === '…' ? (
                <span className={`${itemClassName} text-muted-foreground`}>…</span>
              ) : (
                <PageLink page={item}>{item}</PageLink>
              )}
            </li>
          ),
        )}
        <li>
          {page < totalPages ? (
            <PageLink page={page + 1}>
              <span className="max-md:sr-only">siguiente </span>›
            </PageLink>
          ) : (
            <span className={`${itemClassName} text-muted-foreground`}>
              <span className="max-md:sr-only">siguiente </span>›
            </span>
          )}
        </li>
      </ul>
      {range}
    </nav>
  );
}

function PageLink({ page, children }: { page: number; children: ReactNode }) {
  return (
    <Link
      to="."
      search={(prev) => ({ ...prev, page: page === 1 ? undefined : page })}
      className={`${itemClassName} text-primary underline underline-offset-4 hover:text-strong`}
    >
      {children}
    </Link>
  );
}
