import type { AuthUser } from '@jarvis/schemas';

import { can, roleLabels } from '@/lib/permissions';

// «StatusBar» de docs/diseno.md: el modo («-- LIBROS --»), «solo lectura» si el rol no puede
// escribir y, a la derecha, «usuario · rol». En el móvil, solo el modo. `AuthLayout` la usa
// sin usuario («-- LOGIN --»).
export function StatusBar({
  mode,
  user,
}: {
  mode?: string;
  user?: Pick<AuthUser, 'name' | 'role'>;
}) {
  return (
    <footer className="flex justify-between gap-3 border-t px-4 py-2 text-xs text-muted-foreground">
      <div className="flex gap-3">
        {mode && <strong className="font-bold text-strong">-- {mode.toUpperCase()} --</strong>}
        {user && !can(user.role, 'library:write') && (
          <span className="hidden md:inline">solo lectura</span>
        )}
      </div>
      {user && (
        <span className="hidden md:inline">
          {user.name} · {roleLabels[user.role]}
        </span>
      )}
    </footer>
  );
}
