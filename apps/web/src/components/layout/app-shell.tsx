import type { AuthUser } from '@jarvis/schemas';
import type { ReactNode } from 'react';

import { StatusBar } from './status-bar';
import { TopNav } from './top-nav';

// «AppShell» de docs/diseno.md: `TopNav` arriba, el `<main>` que crece y `StatusBar` abajo.
// Las páginas pintan dentro un `div` con su relleno (las que llevan `Sidebar`, pegado al borde).
export function AppShell({
  user,
  mode,
  onLogout,
  loggingOut,
  children,
}: {
  user: Pick<AuthUser, 'name' | 'role'>;
  mode?: string;
  onLogout: () => void;
  loggingOut?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopNav user={user} onLogout={onLogout} loggingOut={loggingOut} />
      <main className="flex grow flex-col">{children}</main>
      <StatusBar mode={mode} user={user} />
    </div>
  );
}
