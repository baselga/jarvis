import type { BookListQuery, BookListResponse } from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

// `get`, `create`, `update` y `delete` llegan con la ficha y el formulario (tareas 10 y 12).
export function booksApi(request: ApiRequest) {
  return {
    list: (query: BookListQuery) => request<BookListResponse>('GET', '/books', { query }),
  };
}
