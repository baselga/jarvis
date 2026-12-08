import { createFileRoute, redirect } from '@tanstack/react-router';

import { PageHeader } from '@/components/layout/page-header';
import { can } from '@/lib/permissions';

// Provisional: la página llega en la tarea 15.
export const Route = createFileRoute('/gestion/cuenta')({
  staticData: { mode: 'mi cuenta' },
  beforeLoad: ({ context }) => {
    if (!can(context.user.role, 'account:edit')) throw redirect({ to: '/gestion/libros' });
  },
  component: AccountPage,
});

function AccountPage() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/mi-cuenta" />
      <p className="text-muted-foreground">llega en la tarea 15</p>
    </div>
  );
}
