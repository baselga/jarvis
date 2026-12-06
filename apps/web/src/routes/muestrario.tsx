import { createFileRoute, notFound } from '@tanstack/react-router';

import { ShowcasePage } from '@/features/showcase/components/showcase-page';

// Catálogo de componentes, solo en desarrollo: en producción es un 404.
export const Route = createFileRoute('/muestrario')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: ShowcasePage,
});
