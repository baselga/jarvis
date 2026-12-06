import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/gestion/')({
  beforeLoad: () => {
    throw redirect({ to: '/gestion/libros' });
  },
});
