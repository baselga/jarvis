import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/gestion/catalogo/')({
  beforeLoad: () => {
    throw redirect({ to: '/gestion/catalogo/autores' });
  },
});
