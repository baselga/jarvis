import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { type ErrorComponentProps, useRouter } from '@tanstack/react-router';

import { Panel } from '@/components/layout/panel';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';

// `errorComponent` de todas las rutas (docs/datos.md, «Errores: una sola vía»).
// «reintentar» limpia el error de la consulta fallida y vuelve a ejecutar `beforeLoad` y loaders.
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();

  return (
    <main className="flex flex-col gap-5 px-4 py-4 md:px-7 md:py-5">
      <Panel title="error" className="max-w-xl">
        <div className="flex flex-col items-start gap-3 p-3">
          <p>{errorMessage(error)}</p>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              void router.invalidate();
            }}
          >
            reintentar
          </Button>
        </div>
      </Panel>
    </main>
  );
}
