import type { HealthResponse } from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

export function healthApi(request: ApiRequest) {
  return {
    get: () => request<HealthResponse>('GET', '/health'),
  };
}
