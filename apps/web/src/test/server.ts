import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// Respuestas por defecto: la API sana. Cada test cambia las suyas con `server.use(…)`.
export const server = setupServer(
  http.get('/api/health', () => HttpResponse.json({ status: 'ok', db: 'up' })),
);
