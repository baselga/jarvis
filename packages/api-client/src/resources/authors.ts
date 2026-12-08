import type {
  Author,
  AuthorListQuery,
  AuthorListResponse,
  CreateAuthorRequest,
  UpdateAuthorRequest,
} from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

export function authorsApi(request: ApiRequest) {
  return {
    list: (query: AuthorListQuery) => request<AuthorListResponse>('GET', '/authors', { query }),
    create: (body: CreateAuthorRequest) => request<Author>('POST', '/authors', { body }),
    update: (id: string, body: UpdateAuthorRequest) =>
      request<Author>('PATCH', `/authors/${encodeURIComponent(id)}`, { body }),
    delete: (id: string) => request<void>('DELETE', `/authors/${encodeURIComponent(id)}`),
  };
}
