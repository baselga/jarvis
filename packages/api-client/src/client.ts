import { createRequest } from './request.js';
import { authApi } from './resources/auth.js';
import { healthApi } from './resources/health.js';

export interface ApiClientOptions {
  baseUrl: string; // '/api' en la web, 'http://api:3000' en el asistente
  token?: string; // sin token, la sesión va en la cookie
}

// Factoría con cierres: cada función captura la configuración y se puede pasar
// suelta (`queryFn: api.auth.me`) sin `this` ni `.bind`.
export function createApiClient({ baseUrl, token }: ApiClientOptions) {
  const request = createRequest({ baseUrl: baseUrl.replace(/\/+$/, ''), token });
  return {
    auth: authApi(request),
    health: healthApi(request),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
