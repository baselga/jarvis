import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { adultUser } from './fixtures';

// Respuestas por defecto: la API sana y con sesión de un adulto. Cada test cambia las suyas con `server.use(…)`.
export const server = setupServer(
  http.get('/api/health', () => HttpResponse.json({ status: 'ok', db: 'up' })),
  http.get('/api/auth/me', () => HttpResponse.json({ user: adultUser })),
);
