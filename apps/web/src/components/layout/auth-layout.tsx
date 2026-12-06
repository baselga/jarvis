import type { ReactNode } from 'react';

import { LaviSprite } from '@/components/lavi-sprite';

import { StatusBar } from './status-bar';

// «AuthLayout» de docs/diseno.md: Lavi con su bocadillo y, debajo, la página (título y formulario),
// centrados en 520 px como máximo; abajo, la barra de estado.
export function AuthLayout({ bubble, children }: { bubble: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-[520px] grow flex-col justify-center gap-6 px-4 py-5 md:px-7">
        <LaviSprite bubble={bubble} />
        {children}
      </main>
      <StatusBar mode="login" />
    </div>
  );
}
