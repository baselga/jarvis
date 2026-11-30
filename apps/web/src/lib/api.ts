import { createApiClient } from '@jarvis/api-client';

// Sin token: el navegador manda la cookie (mismo origen, gracias al proxy).
export const api = createApiClient({ baseUrl: '/api' });
