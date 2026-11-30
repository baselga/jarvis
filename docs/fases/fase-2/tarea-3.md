# Tarea 3 — `packages/api-client` (núcleo)

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

Existe `@jarvis/api-client`: un `fetch` fino y tipado con `@jarvis/schemas` que sirve a la web (cookie) y al asistente de la fase 3 (`Bearer`). Trae la función de petición común, `ApiError`, la conversión de query string y las funciones de `auth` y `health`. Las tareas siguientes solo añaden recursos.

## Decisiones

- **Respuestas solo tipadas, sin `.parse()`** — la API ya serializa cada respuesta con su esquema Zod; validar otra vez en el cliente sería repetir el trabajo con los mismos esquemas. Si la API cambia, lo avisa el typecheck porque los tipos son compartidos.
- **Peticiones tipadas con el tipo de salida de los esquemas** (`z.infer`, p. ej. `LoginRequest`, `BookListQuery`): en los listados, `limit` y `offset` son obligatorios. La web siempre los calcula y la clave de caché lleva exactamente lo que se envía. `z.input` no sirve: con `z.coerce` es `unknown`. Si el asistente necesita omitirlos, se relaja en la fase 3. _(Resuelve la nota pendiente del plan.)_
- **Endpoints anidados en el recurso hijo:** `POST /books/:id/loans` → `api.loans.create(bookId, body)`, `GET /books/:id/loans` → `api.loans.listByBook(bookId)`, `POST /books/:id/readings` → `api.readings.create(bookId, body)` — coincide con las claves de caché (`['loans', …]`) y con lo que invalida cada mutación. Se documenta en `apps/web/docs/datos.md` (las funciones llegan en las tareas 13 y 14).
- **Las cinco funciones de `auth` ya** (`login`, `me`, `logout`, `changePassword`, `updateMe`) y **`health.get()`** — la tarea 15 y la 4 no tendrán que tocar el paquete.
- **Factoría con cierres, no clase** — `createApiClient` devuelve objetos de funciones que capturan la configuración. Sin `this`, una función se puede pasar suelta (`queryFn: api.auth.me`) sin `.bind`.
- **Las respuestas se devuelven tal cual** (`{ user }`, `{ books, total }`), sin desenvolver — la sesión de la web guarda `{ user }` (ver `rutas.md`) y el cliente no inventa formas que la API no tiene.
- **Fallo de red sin envolver:** el `TypeError` de `fetch` sale tal cual; la web lo trata como un `503` (`datos.md`).
- **Paquete isomorfo:** `lib: ["ES2024", "DOM"]` en su `tsconfig`, sin `@types/node` — `fetch`, `Response` y `URLSearchParams` existen igual en el navegador y en Node 24.

## Especificación

### Paquete

- `packages/api-client/package.json`: `name` `@jarvis/api-client`, `private`, `type: module`, `exports` como `packages/schemas` (condición `development` → `./src/index.ts`, `types`/`default` → `dist/`). Scripts `build`, `typecheck`, `lint` iguales a los de `schemas` y `test: vitest run`. Dependencias: `@jarvis/schemas: workspace:*`; `devDependencies`: `vitest` (misma versión que `apps/api`).
- `tsconfig.json` (extiende `../../tsconfig.base.json`, `rootDir: src`, `outDir: dist`, `lib: ["ES2024", "DOM"]`) y `tsconfig.build.json` (excluye `src/**/*.test.ts`), como en `schemas`.
- Sin `vitest.config`: de `@jarvis/schemas` solo se importan tipos (`import type`), que desaparecen al compilar.
- **Pasos de «Añadir una app o paquete»:** el 1 (`exports` con `development`) y el 4 (`CLAUDE.md`) aquí. El 2 (`COPY` en el `Dockerfile`) y el 3 (volumen anónimo en Compose) no aplican aún: ningún servicio lo usa (la API no). Los hace la tarea 4 al crear el servicio `web`, para `schemas` y `api-client`.

### API pública (`src/index.ts`)

Exporta `createApiClient`, el tipo `ApiClient` (`ReturnType<typeof createApiClient>`), el tipo `ApiClientOptions` y la clase `ApiError`. Nada más.

```ts
const api = createApiClient({ baseUrl: '/api' }); // web: cookie
const api = createApiClient({ baseUrl: 'http://api:3000', token }); // asistente: Bearer
```

### `createApiClient({ baseUrl, token? })`

- `baseUrl` sin barra final (si la trae, se quita). URL = `baseUrl + path + queryString`, con concatenación de texto (`new URL` no admite una base relativa como `/api`).
- Construye la función de petición y compone los recursos: `{ auth: authApi(request), health: healthApi(request) }`.

### Función de petición (`src/request.ts`)

`createRequest({ baseUrl, token })` devuelve `request<T>(method, path, options?: { query?, body? }): Promise<T>`:

- **Sesión:** sin `token` → `credentials: 'include'`; con `token` → cabecera `Authorization: Bearer <token>` (sin tocar `credentials`).
- **Cuerpo:** si `body !== undefined`, `JSON.stringify(body)` y `Content-Type: application/json`; si no, ni cuerpo ni `Content-Type`.
- **Query:** `toQueryString(query)` (abajo).
- **Respuesta correcta** (`res.ok`): `204` → `undefined`; el resto → `await res.json()` como `T`.
- **Respuesta de error:** intenta leer el cuerpo como JSON; si es un objeto con `message` de tipo texto, `new ApiError(res.status, message)`; si no (cuerpo vacío, HTML de un proxy, `/health` con `503` que devuelve `{ status, db }`), `new ApiError(res.status, \`La API respondió ${res.status}\`)`.
- **Fallo de red:** el error de `fetch` se propaga sin tocar.
- Los ids que van en la ruta se escapan con `encodeURIComponent` en cada función de recurso (el asistente puede recibir ids que vienen de un modelo de lenguaje).

### `toQueryString(query?)` (`src/query-string.ts`)

- Entrada: `Record<string, string | number | boolean | null | undefined>` (o `undefined`).
- Omite `undefined`, `null` y los textos vacíos o solo con espacios (`q: ''` no debe llegar como `q=`, que daría `400`).
- `number` y `boolean` con `String(value)` (`loaned: false` → `loaned=false`).
- Con `URLSearchParams` (escapa tildes y espacios). Devuelve `''` si no queda nada, o `?a=1&b=2` en el orden de las claves.

### `ApiError` (`src/api-error.ts`)

`class ApiError extends Error` con `readonly statusCode: number`, `message` y `name = 'ApiError'`. Constructor `(statusCode, message)`. La web la reconoce con `instanceof` (su `isApiError` llega en la tarea 6).

### Recursos

`src/resources/auth.ts` — `authApi(request)`:

| Función                | Petición              | Devuelve                 |
| ---------------------- | --------------------- | ------------------------ |
| `login(body)`          | `POST /auth/login`    | `LoginResponse`          |
| `me()`                 | `GET /auth/me`        | `MeResponse` (`{ user }`) |
| `logout()`             | `POST /auth/logout`   | `void` (`204`)           |
| `changePassword(body)` | `PUT /auth/password`  | `void` (`204`)           |
| `updateMe(body)`       | `PATCH /auth/me`      | `MeResponse`             |

Cuerpos con `LoginRequest`, `ChangePasswordRequest` y `UpdateMeRequest`.

`src/resources/health.ts` — `healthApi(request)`: `get()` → `GET /health` → `HealthResponse`.

**Convención para las tareas siguientes** (va en `CLAUDE.md` del paquete): un archivo por recurso en `src/resources/`, factoría `<recurso>Api(request)`, nombres `list(query)`, `get(id)`, `create(body)`, `update(id, body)`, `delete(id)` y las acciones por su nombre; anidados en el recurso hijo con el id del padre primero; tipos de `@jarvis/schemas` (`import type`), ninguno escrito a mano; respuesta tal cual; se añade en `createApiClient`.

### Documentación

- `packages/api-client/CLAUDE.md`: para qué es, las dos formas de sesión, la convención de recursos de arriba, cómo se prueba y que no valida respuestas (y por qué, en una línea).
- `CLAUDE.md` raíz, «Estructura»: «Hoy existen `apps/api`, `packages/schemas` y `packages/api-client`; …» (quitar «`packages/api-client` llega en la tarea 3»).
- `apps/web/docs/datos.md`, «Cliente de la API»: anidados en el recurso hijo (con los tres ejemplos) y que los listados reciben la query con `limit`/`offset` obligatorios.
- `docs/fases/fase-2-plan.md`, «Notas»: la nota «Pendiente para la tarea 3» pasa a decir qué se decidió (o se borra, remitiendo a `datos.md`).

## Archivos

- `packages/api-client/package.json` — crear
- `packages/api-client/tsconfig.json`, `tsconfig.build.json` — crear
- `packages/api-client/CLAUDE.md` — crear
- `packages/api-client/src/index.ts` — crear: exports públicos
- `packages/api-client/src/client.ts` — crear: `createApiClient`, `ApiClient`, `ApiClientOptions`
- `packages/api-client/src/request.ts` — crear: `createRequest`
- `packages/api-client/src/api-error.ts` — crear: `ApiError`
- `packages/api-client/src/query-string.ts` (+ `.test.ts`) — crear
- `packages/api-client/src/client.test.ts` — crear: petición, sesión, errores (a través de `createApiClient`)
- `packages/api-client/src/resources/health.ts`, `resources/auth.ts` — crear
- `pnpm-lock.yaml` — modificar (`pnpm install`)
- `CLAUDE.md` raíz, `apps/web/docs/datos.md`, `docs/fases/fase-2-plan.md` — modificar (ver «Documentación»)

## Subtareas

- [x] **3.1 — Núcleo:** paquete (`package.json`, `tsconfig`s, `pnpm install`), `ApiError`, `toQueryString`, `createRequest`, `createApiClient` con `health`. Tests: los de `query-string` y los de petición/sesión/errores usando `api.health.get()`.
- [x] **3.2 — `auth` y documentación:** `resources/auth.ts` con las cinco funciones, `CLAUDE.md` del paquete y los cambios de documentación. Tests: los de `auth`.

## Tests

Vitest con `fetch` simulado (`vi.stubGlobal('fetch', vi.fn())` devolviendo `new Response(...)`), sin red ni API. El plan los fija para este paquete; no son de la categoría obligatoria del `CLAUDE.md` raíz (auth/roles se prueban en la API).

`query-string.test.ts`:

- [x] sin query o con todo `undefined`/`null` → `''`
- [x] omite `q: ''` y `q: '   '`
- [x] `limit: 20, offset: 40, loaned: false` → `?limit=20&offset=40&loaned=false`
- [x] escapa tildes y espacios (`q: 'García Márquez'`)

`client.test.ts`:

- [x] URL: `baseUrl` + ruta, también con `baseUrl` terminada en `/` (sin `//`)
- [x] sin `token`: `credentials: 'include'` y sin `Authorization`
- [x] con `token`: `Authorization: Bearer <token>`
- [x] con cuerpo: JSON y `Content-Type: application/json`; sin cuerpo (`logout`): ni cuerpo ni `Content-Type`
- [x] `200` con JSON → devuelve el cuerpo (`health.get()`, `auth.me()`)
- [x] `204` sin cuerpo → `undefined` sin intentar leer JSON (`logout()`, `changePassword()`)
- [x] `409` con `ErrorResponse` → `ApiError` con `statusCode: 409` y el `message` de la API (`instanceof ApiError`)
- [x] error sin JSON (texto/HTML) → `ApiError` con su `statusCode` y «La API respondió 502»
- [x] `/health` con `503` y `{ status: 'error', db: 'down' }` → `ApiError` 503 con el mensaje genérico
- [x] fallo de red (`fetch` rechaza con `TypeError`) → se propaga el mismo `TypeError`
- [x] cada función de `auth` llama al método y la ruta de la tabla
- [x] `const { me } = api.auth; await me()` funciona (sin `this`)

## Conceptos nuevos

- **Paquete de librería isomorfo:** el mismo código corre en el navegador y en Node; por eso el `tsconfig` usa `lib: DOM` y no `@types/node`, y solo usa APIs que existen en los dos (`fetch`, `Response`, `URLSearchParams`).
- **`credentials: 'include'` frente a `Authorization: Bearer`:** el navegador adjunta la cookie `HttpOnly` por su cuenta (el código ni la ve); un cliente que no es navegador guarda el token y lo manda en una cabecera.
- **Error tipado:** una subclase de `Error` con `statusCode` permite decidir con `instanceof` + código, en vez de comparar textos de mensaje, que pueden cambiar.
- **Factoría con cierres frente a clase:** las funciones capturan `baseUrl` y `token` del ámbito en que se crearon; no dependen de `this` y se pueden pasar sueltas como callbacks.
- **`fetch` simulado en tests:** `vi.stubGlobal` sustituye el `fetch` global por uno falso que devuelve `Response` reales; se prueba el cliente sin levantar la API.

## Fuera de alcance

- Funciones de libros, catálogo, préstamos, lecturas y usuarios — cada una en su tarea (8–16).
- Instancia `src/lib/api.ts` de la web, `isApiError`/`errorMessage` — tareas 4 y 6.
- `COPY` en un `Dockerfile` y volumen en Compose para el paquete — tarea 4.
- Tratar `502`/`504` del proxy como «Jarvis no responde» — lo decide `errorMessage` en la tarea 6 (el cliente conserva el código real).
- Timeouts y cancelación (`AbortSignal`) — no hacen falta ahora; si se necesitan (p. ej. TanStack Query pasa `signal`), se añade como opción de `request`.
- Validar respuestas en tiempo de ejecución.

## Registro de implementación

### 3.1 — Núcleo

- **Archivos creados:** `packages/api-client/{package.json,tsconfig.json,tsconfig.build.json}`, `src/{index,client,request,api-error,query-string}.ts`, `src/resources/health.ts`, `src/query-string.test.ts`, `src/client.test.ts`. Modificado: `pnpm-lock.yaml`.
- **Desviaciones:** ninguna de comportamiento. El tipo de la función de petición se llama `ApiRequest` (no `Request`) para no tapar el `Request` global de DOM; `toQueryString` exporta además el tipo `Query`.
- **Tests:** 15 (4 de `query-string`, 11 de cliente con `health.get()`). Quedan para 3.2, porque necesitan `auth`: la mitad «con cuerpo» del test de cuerpo (la de «sin cuerpo» ya se prueba con `GET /health`), `200` con `auth.me()`, `204` (`logout`/`changePassword`), métodos y rutas de `auth` y `me()` suelta (la versión suelta ya se prueba con `health.get`).
- **Para la revisión:** `ApiError.name` es `override readonly name = 'ApiError'` (campo de clase, se asigna tras `super`); `errorMessage` traga cualquier fallo de `res.json()` y cae al mensaje genérico.

### 3.2 — `auth` y documentación

- **Archivos creados:** `packages/api-client/src/resources/auth.ts`, `packages/api-client/CLAUDE.md`. Modificados: `src/client.ts` (añade `auth`), `src/client.test.ts`, `CLAUDE.md` raíz («Estructura»), `apps/web/docs/datos.md` («Cliente de la API»: anidados y query de listados), `docs/fases/fase-2-plan.md` (la nota pendiente pasa a «Decidido en la tarea 3», remitiendo a `datos.md`).
- **Desviaciones:** ninguna.
- **Tests:** 10 nuevos en `describe('auth')` (25 en total): cuerpo JSON con `login`, sin cuerpo con `logout`, `200` con `me()`, `204` con `logout`/`changePassword`, método y ruta de las cinco funciones (`it.each`) y `me` suelta.
- **Para la revisión:** el test de `204` comprueba «sin leer JSON» con `vi.spyOn(Response.prototype, 'json')`; el `CLAUDE.md` del paquete incluye la convención de recursos y una sección de estructura que no pedía la especificación.

## Revisión

Resultado: lista para terminar

Especificación, tests y documentación cumplidos; typecheck, lint, Prettier y tests (25 del paquete, 389 de la API) en verde. Revisado aparte lo que pedía el registro: `ApiError` con `name` como campo de clase sale bien también en la traza (`ApiError: …`), y el espía de `Response.prototype.json` deja pasar la llamada, así que aunque no se restaure al fallar no afecta a otros tests.

- [x] **R1 · opcional · trivial · (aceptada) · `packages/api-client/CLAUDE.md:41`** — ningún test comprueba que `request` añada la query a la URL: si se quitara `toQueryString(query)` en `src/request.ts:34`, seguirían pasando todos (no hay aún ningún recurso con query). → Añadir a la convención de tests «en los listados, también la URL con la query (`/books?limit=…`)», para que el primer `list` (tarea 8) lo cubra. Es la única rama del núcleo sin test.

## Cierre

- **Documentado:** `packages/api-client/CLAUDE.md` (uso, estructura, cómo añadir un recurso y cómo probarlo); `CLAUDE.md` raíz («Estructura»: el paquete ya existe); `apps/web/docs/datos.md` («Cliente de la API»: anidados en el recurso hijo y query de listados con `limit`/`offset` obligatorios); «Notas» de `fase-2-plan.md` (lo decidido aquí, remitiendo a `datos.md`, y que los pasos 2 y 3 de «Añadir una app o paquete» los hace la tarea 4).
- **Pendientes para otras tareas:** tarea 4, `COPY` en el `Dockerfile` de la web y volumen anónimo en Compose para `schemas` y `api-client`; tarea 6, `isApiError`/`errorMessage` (y tratar `502`/`504` como «Jarvis no responde»); tarea 8, el primer `list` prueba también la URL con la query (R1).
- **Deuda:** cancelación con `AbortSignal` en `request`, apuntada en `docs/deuda.md` (mejoras posibles).
