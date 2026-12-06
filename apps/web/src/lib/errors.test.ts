import { ApiError } from '@jarvis/api-client';
import { describe, expect, it } from 'vitest';

import { errorMessage, isApiError } from './errors';

describe('isApiError', () => {
  it('reconoce un ApiError y, si se pide, su código', () => {
    const error = new ApiError(404, 'No existe');
    expect(isApiError(error)).toBe(true);
    expect(isApiError(error, 404)).toBe(true);
    expect(isApiError(error, 401)).toBe(false);
    expect(isApiError(new TypeError('Failed to fetch'))).toBe(false);
  });
});

describe('errorMessage', () => {
  it.each([400, 404, 409])('%i: el message de la API', (status) => {
    expect(errorMessage(new ApiError(status, 'Ya existe un autor con ese nombre'))).toBe(
      'Ya existe un autor con ese nombre',
    );
  });

  it('403: no tienes permiso', () => {
    expect(errorMessage(new ApiError(403, 'Forbidden'))).toBe('No tienes permiso para esto');
  });

  it.each([new ApiError(503, 'Service Unavailable'), new TypeError('Failed to fetch')])(
    '503 y fallo de red: Jarvis no responde',
    (error) => {
      expect(errorMessage(error)).toBe('Jarvis no responde, prueba en un momento');
    },
  );

  it('500: algo ha fallado', () => {
    expect(errorMessage(new ApiError(500, 'Internal Server Error'))).toBe('Algo ha fallado');
  });
});
