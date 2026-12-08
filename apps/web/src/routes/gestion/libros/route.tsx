import { createFileRoute } from '@tanstack/react-router';

// Sin `component`: pinta el `<Outlet>` de sus hijas, que heredan el modo de la `StatusBar`.
export const Route = createFileRoute('/gestion/libros')({
  staticData: { mode: 'libros' },
});
