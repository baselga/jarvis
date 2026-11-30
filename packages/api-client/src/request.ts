import { ApiError } from './api-error.js';
import { type Query, toQueryString } from './query-string.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Query;
  body?: unknown;
}

export type ApiRequest = <T>(
  method: HttpMethod,
  path: string,
  options?: RequestOptions,
) => Promise<T>;

export function createRequest({ baseUrl, token }: { baseUrl: string; token?: string }): ApiRequest {
  return async function request<T>(
    method: HttpMethod,
    path: string,
    { query, body }: RequestOptions = {},
  ): Promise<T> {
    const headers: Record<string, string> = {};
    const init: RequestInit = { method, headers };
    // Navegador: adjunta la cookie de sesión. Otro cliente: manda el token.
    if (token === undefined) init.credentials = 'include';
    else headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) {
      init.body = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
    }

    // Un fallo de red (`TypeError`) se propaga tal cual.
    const res = await fetch(`${baseUrl}${path}${toQueryString(query)}`, init);
    if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
    if (res.status === 204) return undefined as T;
    // Sin `.parse()`: la API ya serializa con el mismo esquema Zod.
    return (await res.json()) as T;
  };
}

// El `message` de `ErrorResponse` si lo hay; si no (cuerpo vacío, HTML de un
// proxy, `/health` caído), uno genérico con el código.
async function errorMessage(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof data.message === 'string'
    ) {
      return data.message;
    }
  } catch {
    // No era JSON.
  }
  return `La API respondió ${res.status}`;
}
