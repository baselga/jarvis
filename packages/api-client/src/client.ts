import { createRequest } from './request.js';
import { authApi } from './resources/auth.js';
import { authorsApi } from './resources/authors.js';
import { booksApi } from './resources/books.js';
import { genresApi } from './resources/genres.js';
import { healthApi } from './resources/health.js';
import { sagasApi } from './resources/sagas.js';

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
    authors: authorsApi(request),
    books: booksApi(request),
    genres: genresApi(request),
    health: healthApi(request),
    sagas: sagasApi(request),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
