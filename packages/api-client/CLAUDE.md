# packages/api-client — convenciones

Cliente tipado de la API: un `fetch` fino con los tipos de `@jarvis/schemas`. Lo usan la web (`apps/web`) y el asistente (fase 3). Conoce la API por `docs/api-contrato.md` del raíz, nunca leyendo `apps/api`. Isomorfo: corre en el navegador y en Node, así que solo usa `fetch`, `Response` y `URLSearchParams` (`lib: DOM` en el `tsconfig`, sin `@types/node`).

## Uso

```ts
const api = createApiClient({ baseUrl: '/api' }); // web: el navegador manda la cookie
const api = createApiClient({ baseUrl: 'http://api:3000', token }); // asistente: Bearer
```

- **Sin `token`:** `credentials: 'include'`; la cookie `HttpOnly` la adjunta el navegador.
- **Con `token`:** cabecera `Authorization: Bearer <token>`.
- Exporta solo `createApiClient`, `ApiClient`, `ApiClientOptions` y `ApiError`.
- Un error de la API es `ApiError` (`statusCode` y el `message` de la API, o «La API respondió N» si no lo trae). Un fallo de red sale tal cual (`TypeError` de `fetch`).
- **No valida respuestas:** la API ya las serializa con el mismo esquema Zod, y si cambia lo avisa el typecheck.

## Estructura

```
src/index.ts           Exports públicos.
src/client.ts          createApiClient: crea la función de petición y compone los recursos.
src/request.ts         createRequest: sesión, cuerpo JSON, query, 204, ApiError.
src/query-string.ts    toQueryString: omite undefined, null y textos vacíos.
src/api-error.ts       ApiError.
src/resources/<x>.ts   Un archivo por recurso.
```

## Añadir un recurso

- Un archivo en `src/resources/` con la factoría `<recurso>Api(request)`, que devuelve un objeto de funciones flecha (sin `this`: se pasan sueltas, `queryFn: api.auth.me`).
- Nombres: `list(query)`, `get(id)`, `create(body)`, `update(id, body)`, `delete(id)`; las acciones, por su nombre (`return(id, body)`).
- **Anidados en el recurso hijo,** con el id del padre primero: `POST /books/:id/loans` → `api.loans.create(bookId, body)`, `GET /books/:id/loans` → `api.loans.listByBook(bookId)`.
- Los ids de la ruta, con `encodeURIComponent` (el asistente puede recibirlos de un modelo de lenguaje).
- Tipos de `@jarvis/schemas` con `import type`, ninguno escrito a mano. Peticiones con el tipo de salida (`z.infer`): en los listados, `limit` y `offset` son obligatorios.
- La respuesta tal cual (`{ user }`, `{ books, total }`), sin desenvolver.
- Se añade en `createApiClient` (`src/client.ts`).

## Tests

Vitest con `fetch` simulado (`vi.stubGlobal('fetch', vi.fn())` devolviendo `new Response(...)`), sin red ni API: `pnpm --filter @jarvis/api-client test`. Los de petición, sesión y errores van en `client.test.ts`, a través de `createApiClient`; para cada recurso, que cada función llame al método y la ruta que tocan (en los listados, también la URL con la query: `/books?limit=…`).
