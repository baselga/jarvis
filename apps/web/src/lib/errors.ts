import { ApiError } from '@jarvis/api-client';

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.statusCode === status);
}

// El texto que ve la persona para cualquier error (ver docs/datos.md, «Errores: una sola vía»).
// Lo que no es `ApiError` es un fallo de red (el `TypeError` de `fetch`): cuenta como un `503`.
export function errorMessage(error: unknown): string {
  if (!isApiError(error) || error.statusCode === 503) {
    return 'Jarvis no responde, prueba en un momento';
  }
  switch (error.statusCode) {
    case 400:
    case 404:
    case 409:
      return error.message; // pensado para personas
    case 403:
      return 'No tienes permiso para esto';
    default:
      return 'Algo ha fallado';
  }
}
