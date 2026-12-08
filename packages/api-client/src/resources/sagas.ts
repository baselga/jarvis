import type {
  CreateSagaRequest,
  Saga,
  SagaListQuery,
  SagaListResponse,
  UpdateSagaRequest,
} from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

export function sagasApi(request: ApiRequest) {
  return {
    list: (query: SagaListQuery) => request<SagaListResponse>('GET', '/sagas', { query }),
    create: (body: CreateSagaRequest) => request<Saga>('POST', '/sagas', { body }),
    update: (id: string, body: UpdateSagaRequest) =>
      request<Saga>('PATCH', `/sagas/${encodeURIComponent(id)}`, { body }),
    delete: (id: string) => request<void>('DELETE', `/sagas/${encodeURIComponent(id)}`),
  };
}
