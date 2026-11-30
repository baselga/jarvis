import { ApiError } from '@jarvis/api-client';
import { describe, expect, it } from 'vitest';

import { shouldRetry } from './query-client';

const unavailable = new ApiError(503, 'Service Unavailable');
const network = new TypeError('Failed to fetch');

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
