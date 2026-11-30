import { createFileRoute, redirect } from '@tanstack/react-router';

// Provisional: la tarea 6 lo cambia por el redirect a /gestion/libros.
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: '/estado' });
  },
});
