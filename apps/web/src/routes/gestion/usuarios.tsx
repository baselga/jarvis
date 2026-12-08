import { createFileRoute, redirect } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';
import { can } from '@/lib/permissions';

// Provisional: la página llega en la tarea 16.
export const Route = createFileRoute('/gestion/usuarios')({
  staticData: { mode: 'usuarios' },
  beforeLoad: ({ context }) => {
    if (!can(context.user.role, 'users:manage')) throw redirect({ to: '/gestion/libros' });
  },
  component: UsersPage,
});

function UsersPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/usuarios" />
      <p className="text-muted-foreground">llega en la tarea 16</p>
    </div>
  );
}
