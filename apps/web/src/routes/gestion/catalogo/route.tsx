import { useSuspenseQueries } from '@tanstack/react-query';
import { createFileRoute, Outlet } from '@tanstack/react-router';

import { Sidebar, SidebarLink, SidebarNav } from '@/components/layout/sidebar';
import { catalogConfig, type CatalogKind, catalogKinds } from '@/features/catalog/catalog-config';
import { catalogQueries } from '@/features/catalog/queries';

// Contadores del lateral: sin endpoint de recuento, la página más pequeña posible y su `total`.
// Su clave empieza por el recurso: crear o borrar la invalida sin código extra.
const countQuery = (kind: CatalogKind) => catalogQueries.list(kind, { limit: 1, offset: 0 });

// Layout del catálogo: lateral con los tres tipos y la página del tipo elegido. Sus hijas
// heredan el modo de la `StatusBar`.
export const Route = createFileRoute('/gestion/catalogo')({
  staticData: { mode: 'catálogo' },
  loader: ({ context }) =>
    Promise.all(catalogKinds.map((kind) => context.queryClient.ensureQueryData(countQuery(kind)))),
  component: CatalogLayout,
});

function CatalogLayout() {
  const counts = useSuspenseQueries({ queries: catalogKinds.map(countQuery) });
  return (
    <div className="flex grow flex-col md:flex-row">
      <Sidebar label="Catálogo" path="~/catálogo">
        <SidebarNav label="Tipos">
          {catalogKinds.map((kind, i) => (
            <SidebarLink key={kind} to={catalogConfig[kind].to} count={counts[i]?.data.total}>
              {catalogConfig[kind].navLabel}
            </SidebarLink>
          ))}
        </SidebarNav>
      </Sidebar>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
