import { ApiError } from '@jarvis/api-client';
import { MutationObserver } from '@tanstack/react-query';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createQueryClient, shouldRetry } from './query-client';

const unavailable = new ApiError(503, 'Service Unavailable');
const network = new TypeError('Failed to fetch');
const unauthorized = new ApiError(401, 'No autenticado');

describe('shouldRetry', () => {
  it('reintenta un 503 y un fallo de red mientras no van 2 fallos', () => {
    for (const failureCount of [0, 1]) {
      expect(shouldRetry(failureCount, unavailable)).toBe(true);
      expect(shouldRetry(failureCount, network)).toBe(true);
    }
  });

  it('deja de reintentar con 2 fallos', () => {
    expect(shouldRetry(2, unavailable)).toBe(false);
    expect(shouldRetry(2, network)).toBe(false);
  });

  it.each([400, 404, 500])('no reintenta un ApiError %i', (statusCode) => {
    expect(shouldRetry(0, new ApiError(statusCode, 'error'))).toBe(false);
  });
});

describe('onError del queryClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function setup() {
    const onUnauthorized = vi.fn();
    const queryClient = createQueryClient({ onUnauthorized, retry: false });
    return { onUnauthorized, queryClient };
  }

  // `fetchQuery` rechaza con el error de la consulta: aquí solo importa lo que hace el `onError`.
  function failQuery(
    queryClient: ReturnType<typeof createQueryClient>,
    error: Error,
    meta?: { handles401?: boolean },
  ) {
    return queryClient
      .fetchQuery({ queryKey: ['test'], queryFn: () => Promise.reject(error), meta, staleTime: 0 })
      .catch(() => undefined);
  }

  function failMutation(
    queryClient: ReturnType<typeof createQueryClient>,
    error: Error,
    meta?: { handles401?: boolean; handlesErrors?: boolean },
  ) {
    return new MutationObserver(queryClient, { mutationFn: () => Promise.reject(error), meta })
      .mutate()
      .catch(() => undefined);
  }

  it('consulta con 401 → onUnauthorized', async () => {
    const { onUnauthorized, queryClient } = setup();
    await failQuery(queryClient, unauthorized);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('consulta handles401 sin datos (primera carga) → no llama', async () => {
    const { onUnauthorized, queryClient } = setup();
    await failQuery(queryClient, unauthorized, { handles401: true });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('consulta handles401 con datos (refresco) → onUnauthorized', async () => {
    const { onUnauthorized, queryClient } = setup();
    queryClient.setQueryData(['test'], { user: 'Luis' });
    await failQuery(queryClient, unauthorized, { handles401: true });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('consulta con otro error → no llama ni avisa', async () => {
    const { onUnauthorized, queryClient } = setup();
    const toastError = vi.spyOn(toast, 'error');
    await failQuery(queryClient, unavailable);
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('mutación con 401 → onUnauthorized, sin aviso', async () => {
    const { onUnauthorized, queryClient } = setup();
    const toastError = vi.spyOn(toast, 'error');
    await failMutation(queryClient, unauthorized);
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('mutación handles401 con 401 → no llama ni avisa', async () => {
    const { onUnauthorized, queryClient } = setup();
    const toastError = vi.spyOn(toast, 'error');
    await failMutation(queryClient, unauthorized, { handles401: true });
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('mutación con otro error → aviso con errorMessage, sin onUnauthorized', async () => {
    const { onUnauthorized, queryClient } = setup();
    const toastError = vi.spyOn(toast, 'error');
    await failMutation(queryClient, new ApiError(403, 'Forbidden'));
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('No tienes permiso para esto');
  });

  it('mutación handlesErrors con otro error → sin aviso', async () => {
    const { onUnauthorized, queryClient } = setup();
    const toastError = vi.spyOn(toast, 'error');
    await failMutation(queryClient, unavailable, { handlesErrors: true });
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });
});
