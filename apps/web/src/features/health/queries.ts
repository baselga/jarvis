import { queryOptions } from '@tanstack/react-query';

import { api } from '../../lib/api';

// Sin reintentos: en la página de diagnóstico un `503` se ve al momento.
export const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: api.health.get,
  retry: false,
});
