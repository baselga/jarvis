import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { adultUser } from './fixtures';

// Respuestas por defecto: la API sana, con sesión de un adulto y el catálogo y los libros vacíos.
// Cada test cambia las suyas con `server.use(…)`.
export const server = setupServer(
  http.get('/api/health', () => HttpResponse.json({ status: 'ok', db: 'up' })),
  http.get('/api/auth/me', () => HttpResponse.json({ user: adultUser })),
  http.get('/api/authors', () => HttpResponse.json({ authors: [], total: 0 })),
  http.get('/api/genres', () => HttpResponse.json({ genres: [], total: 0 })),
  http.get('/api/sagas', () => HttpResponse.json({ sagas: [], total: 0 })),
  http.get('/api/books', () => HttpResponse.json({ books: [], total: 0 })),
);
