import type {
  CreateGenreRequest,
  Genre,
  GenreListQuery,
  GenreListResponse,
  UpdateGenreRequest,
} from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

export function genresApi(request: ApiRequest) {
  return {
    list: (query: GenreListQuery) => request<GenreListResponse>('GET', '/genres', { query }),
    create: (body: CreateGenreRequest) => request<Genre>('POST', '/genres', { body }),
    update: (id: string, body: UpdateGenreRequest) =>
      request<Genre>('PATCH', `/genres/${encodeURIComponent(id)}`, { body }),
    delete: (id: string) => request<void>('DELETE', `/genres/${encodeURIComponent(id)}`),
  };
}
