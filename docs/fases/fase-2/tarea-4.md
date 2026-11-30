# Tarea 4 — Esqueleto de `apps/web`

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

Existe `apps/web`: Vite + React + TypeScript con TanStack Router y Query, Tailwind v4, el proxy `/api` y el servicio `web` en Compose. La página `/estado` muestra el `/health` de la API pedido por el proxy, lo que demuestra que todas las piezas encajan. ESLint, Vitest, Testing Library y MSW quedan montados, con un test de humo, para que las tareas 5–16 solo añadan pantallas.

## Decisiones

- **Página de diagnóstico propia, `/estado`**, fuera de `/gestion` y sin sesión (`/health` es público). Se queda para siempre. `/` redirige a `/estado` hasta la tarea 6, que lo cambia por el redirect a `/gestion/libros` que fija `rutas.md`. — Se decidió en la entrevista: así hay una página para comprobar que la API responde sin tener que iniciar sesión.
- **`healthQuery` con `retry: false`**: en una página de diagnóstico, un `503` debe verse al momento, no tras los reintentos por defecto. — La política global reintenta los `503`, y aquí eso solo retrasaría la respuesta.
- **`query-client.ts` ya trae los valores por defecto de `datos.md`** (`staleTime` 30 s, `refetchOnWindowFocus`, reintentos solo para `503` y red, como mucho 2; mutaciones sin reintento). `onUnauthorized` y el `Register` de `meta` llegan en la tarea 6. — La política de reintentos es lógica pura y se prueba aquí.
- **ESLint de la web como bloque en el `eslint.config.js` raíz** (`files: ['apps/web/**']`), con las dependencias en el `package.json` raíz. — Una sola configuración, como el bloque que ya existe para las rutas de la API.
- **jsdom como entorno de Vitest** — Es el estándar con Testing Library y no hace falta más.
- **Devtools de Query y del router solo en desarrollo** — Para ver la caché y las rutas mientras se aprende; en producción no se cargan.
- **Las dependencias de la web, en `apps/web/package.json`; las de ESLint, en la raíz.**
- **`verifyDepsBeforeRun: false` en `pnpm-workspace.yaml`** (acordado durante 4.1). — pnpm 11 comprueba las dependencias antes de cada `pnpm run`. En el contenedor de la API veía los `node_modules` del host en `apps/web` y `packages/api-client` (sin volumen anónimo en ese servicio), intentaba reinstalar y abortaba (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`). Tras cambiar dependencias se sigue reconstruyendo a mano.
- **Sin `build` de producción en esta tarea**: la imagen con estáticos servidos por Caddy es de la fase 4. Allí se decide cómo resuelve `@jarvis/*` el build (en desarrollo, Vite y Vitest usan la condición `development` → `src/`).

## Especificación

### App (`apps/web`)

- **`package.json`** (`@jarvis/web`, `private`, `type: module`). Scripts: `dev` (`vite`), `typecheck`, `lint` (`eslint .`), `test` (`vitest run`). Dependencias: `react`, `react-dom`, `@tanstack/react-router`, `@tanstack/react-query`, `@jarvis/api-client` y `@jarvis/schemas` (`workspace:*`). Desarrollo: `vite`, `@vitejs/plugin-react`, `@tanstack/router-plugin`, `tailwindcss`, `@tailwindcss/vite`, `@types/react`, `@types/react-dom`, devtools de Query y del router, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom` y `msw`. Versiones estables actuales.
- **TypeScript:** extiende `tsconfig.base.json` cambiando lo que pide Vite (`module: ESNext`/`Preserve`, `moduleResolution: bundler`, `jsx: react-jsx`, `lib` con DOM, `noEmit`, tipos `vite/client`). `vite.config.ts` también se comprueba y se pasa por el lint, pero los tipos de Node no llegan a `src/` (p. ej. un `tsconfig.node.json` aparte, o un tsconfig de solución con referencias). `typecheck` comprueba los dos. El `projectService` de typescript-eslint debe encontrar `vite.config.ts`.
- **`vite.config.ts`:**
  - Plugins: router de TanStack (`target: 'react'`, `autoCodeSplitting: true`, antes del de React), React y Tailwind.
  - `server`: `host: true` (para entrar desde fuera del contenedor), puerto 5173 y `strictPort`.
  - Proxy: `'/api'` → `process.env.API_PROXY_TARGET ?? 'http://localhost:3000'`, con `changeOrigin` y `rewrite` que quita el prefijo `/api`.
  - `test`: `environment: 'jsdom'`, `setupFiles: ['src/test/setup.ts']`.
- **`index.html`**: `lang="es"`, título «Jarvis», `<div id="root">` y `src/main.tsx`.
- **`src/main.tsx`**: crea el `queryClient` con `createQueryClient()` y el router con `createAppRouter(queryClient)`, y monta `QueryClientProvider` y `RouterProvider`. El orden de `docs/web.md`, «Arranque», sin `lib/zod.ts` (tarea 5), ni `<Toaster>` (5), ni `onUnauthorized` (6).
- **`src/router.tsx`**: `createAppRouter(queryClient)` → `createRouter({ routeTree, context: { queryClient }, defaultPreload: 'intent', defaultPreloadStaleTime: 0 })`, más la declaración `Register` del router. Es una factoría para que los tests creen un router nuevo con su propio `queryClient` y su historial en memoria.
- **`src/routeTree.gen.ts`**: lo genera el plugin. Se versiona y queda fuera de Prettier (`.prettierignore`) y de ESLint.
- **Rutas:**
  - `routes/__root.tsx`: `createRootRouteWithContext<{ queryClient: QueryClient }>()`, `<Outlet>`, `notFoundComponent` con un texto simple («Esta página no existe» y un enlace a `/`) y los devtools solo en desarrollo.
  - `routes/index.tsx`: `beforeLoad` → `redirect({ to: '/estado' })` (provisional, hasta la 6).
  - `routes/estado.tsx`: `loader` sin `await` (la página pinta sus propios estados) y una página que compone `HealthStatus`.
- **`src/features/health/queries.ts`**: `healthQuery = queryOptions({ queryKey: ['health'], queryFn: api.health.get, retry: false })`.
- **`src/features/health/components/health-status.tsx`**: lee con `useQuery(healthQuery)` y muestra:
  - Cargando → «comprobando…».
  - `200` → «api: ok · db: up».
  - `ApiError` con `503` → «api: ok · db: down».
  - Cualquier otro error (red, `502`/`504`/`500` del proxy) → «api: no responde», con el detalle (`statusCode` o mensaje).
  - Botón «comprobar de nuevo» (`refetch`).
  - Tailwind sin tema (el tema llega en la tarea 5).
- **`src/lib/api.ts`**: `export const api = createApiClient({ baseUrl: '/api' })`.
- **`src/lib/query-client.ts`**: `createQueryClient()` con los valores por defecto de `datos.md`. La decisión de reintentar sale a una función pura exportada (`shouldRetry(failureCount, error)`): `true` si `failureCount < 2` y el error es un `ApiError` `503` o no es un `ApiError` (fallo de red). Las mutaciones van con `retry: false`.
- **`src/index.css`**: `@import 'tailwindcss';` (el tema llega en la 5).

### Tests (`src/test/`)

- **`setup.ts`**: `@testing-library/jest-dom/vitest`; servidor MSW con `listen({ onUnhandledRequest: 'error' })`, `resetHandlers` tras cada test y `close` al final; `cleanup` de Testing Library si no es automático.
- **`server.ts`**: `setupServer(...handlers)`, con un handler por defecto de `GET /api/health` → `200 { status: 'ok', db: 'up' }`.
- **`render.tsx`**: `renderRoute(path)` crea un `QueryClient` nuevo con `retry: false` y el router de `createAppRouter` con `createMemoryHistory({ initialEntries: [path] })`, renderiza el `RouterProvider` dentro del `QueryClientProvider` y devuelve lo de `render` y el `router`.
- **Riesgo conocido:** el `fetch` de Node no acepta URLs relativas (`/api/health`) y jsdom no trae `fetch` propio. Si falla, se resuelve en `test/setup.ts` (p. ej. un `fetch` que resuelve la URL contra `location.origin`) sin tocar `lib/api.ts`. Lo que se elija se documenta en el comentario del setup.
- `fixtures.ts` llega en la tarea 6.

### Docker

- **`apps/web/Dockerfile`**: etapas `base` (Node 24 alpine + corepack), `deps` (`COPY` del `package.json` raíz, el lockfile, `pnpm-workspace.yaml` y los `package.json` de `apps/web`, `packages/schemas` y `packages/api-client`; `pnpm install --frozen-lockfile`) y `dev` (`EXPOSE 5173`, `CMD pnpm --filter @jarvis/web dev`). Sin `build`/`prod` (fase 4). Mismo estilo y comentarios que `apps/api/Dockerfile`.
- **`docker-compose.yml`**, servicio `web`:
  - `build` con `target: dev`, `restart: unless-stopped`, `API_PROXY_TARGET: http://api:3000`.
  - `ports: '5173:5173'` y `depends_on: api`.
  - Volúmenes: `.:/app` y los anónimos `/app/node_modules`, `/app/apps/web/node_modules`, `/app/packages/schemas/node_modules` y `/app/packages/api-client/node_modules` (pasos 2 y 3 de «Añadir una app o paquete»).
- Si Vite no ve los cambios del host dentro del contenedor, se activa `server.watch.usePolling` con una variable (p. ej. `CHOKIDAR_USEPOLLING`) y se anota el motivo. Solo si hace falta: hoy `tsx watch` en la API funciona sin polling.

### ESLint (bloque en `eslint.config.js` raíz)

- `globalIgnores` añade `apps/web/src/routeTree.gen.ts`.
- Bloque `files: ['apps/web/**/*.{ts,tsx}']`: `globals.browser`, `eslint-plugin-react-hooks` (recomendado) y `@tanstack/eslint-plugin-query` (recomendado). También `@tanstack/eslint-plugin-router` (recomendado: el orden de propiedades de `createFileRoute` afecta a la inferencia de tipos).
- Dependencias en el `package.json` raíz.

### Documentación

- **`apps/web/README.md`**: cómo arrancar (Docker y host), `API_PROXY_TARGET`, `/estado`, comandos (`dev`, `typecheck`, `lint`, `test`) y devtools.
- **`README.md` raíz**: la web en `http://localhost:5173` (y `/estado`), estructura (`apps/web`, `packages/api-client`) y que la frase final sobre «se crean en su fase» deje de nombrar lo que ya existe.
- **`CLAUDE.md` raíz**, «Estructura»: `apps/web` ya existe.
- **`apps/web/CLAUDE.md`**: en «Estructura», `features/health` (4), `routes/estado.tsx` y `createAppRouter`; en «Desarrollo», lo que haya cambiado al montarlo.
- **`apps/web/docs/rutas.md`**: en el árbol, `estado.tsx` (diagnóstico, público) e `index.tsx` provisional hasta la 6.

## Archivos

- `apps/web/package.json` — crear
- `apps/web/tsconfig.json` (+ `tsconfig.node.json` o similar) — crear
- `apps/web/vite.config.ts` — crear: plugins, proxy, test
- `apps/web/index.html` — crear
- `apps/web/src/main.tsx`, `src/router.tsx`, `src/routeTree.gen.ts` (generado) — crear
- `apps/web/src/routes/__root.tsx`, `routes/index.tsx`, `routes/estado.tsx` — crear
- `apps/web/src/features/health/queries.ts`, `features/health/components/health-status.tsx` (+ `.test.tsx`) — crear
- `apps/web/src/lib/api.ts`, `lib/query-client.ts` (+ `.test.ts`) — crear
- `apps/web/src/index.css` — crear
- `apps/web/src/test/setup.ts`, `test/server.ts`, `test/render.tsx` — crear
- `apps/web/Dockerfile`, `apps/web/README.md` — crear
- `docker-compose.yml` — modificar: servicio `web`
- `eslint.config.js`, `package.json` raíz — modificar: bloque y plugins de la web
- `.prettierignore` — modificar: `routeTree.gen.ts`
- `pnpm-workspace.yaml` — modificar: `verifyDepsBeforeRun: false`
- `pnpm-lock.yaml` — modificar (instalación)
- `README.md`, `CLAUDE.md` raíz, `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md` — modificar: documentación

## Subtareas

- [x] **4.1 — La app en el host:** `package.json`, tsconfig, `vite.config.ts` (plugins y proxy), `index.html`, `main.tsx`, `router.tsx`, rutas (`__root`, `index`, `estado`), `features/health`, `lib/api.ts`, `lib/query-client.ts`, `index.css` y `.prettierignore`. Comprobación: con la API en Docker, `pnpm --filter @jarvis/web dev` y `http://localhost:5173/estado` muestra «api: ok · db: up»; con `docker compose stop postgres`, «db: down»; con la API parada, «api: no responde». `/` → `/estado`; una URL inventada → «no existe». `pnpm -r typecheck` en verde. Tests: ninguno (llegan en 4.3).
- [x] **4.2 — Docker:** `apps/web/Dockerfile`, servicio `web` en Compose, `README.md` raíz y de la app, y «Estructura» del `CLAUDE.md` raíz. Comprobación: `docker compose up -d --build -V` y `/estado` en verde desde el navegador; al editar un componente en el host, se recarga la página. Tests: ninguno.
- [x] **4.3 — Lint y tests:** bloque de ESLint y dependencias en la raíz; script `lint`; Vitest + jsdom + Testing Library + MSW (`test/setup.ts`, `server.ts`, `render.tsx`); los dos tests; `apps/web/CLAUDE.md` y `rutas.md`. Comprobación: `pnpm -r lint` y `pnpm -r test` en verde, y un hook mal usado o una `queryKey` incompleta dan error de lint. Tests: los de abajo.

## Tests

Ninguno es obligatorio según el `CLAUDE.md` (no hay auth, roles ni permisos). Se decidieron en la entrevista para que el montaje de tests quede probado antes de la tarea 6.

- [x] `/estado` con el handler por defecto (`200 ok/up`) muestra «api: ok · db: up» (humo: router, Query, api-client y MSW reales).
- [x] `/estado` con `GET /api/health` → `503 { status: 'error', db: 'down' }` muestra «db: down».
- [x] `shouldRetry`: reintenta un `ApiError` `503` y un error que no es `ApiError` (red) mientras `failureCount < 2`; no reintenta con `failureCount` 2; no reintenta `ApiError` `400`, `404` ni `500`.

## Conceptos nuevos

- **Proxy de desarrollo de Vite:** el servidor de Vite reenvía `/api/*` a la API. El navegador ve un solo origen, así que no hace falta CORS y la cookie funciona como en producción (allí lo hará Caddy).
- **Rutas generadas:** el plugin del router lee `src/routes/` y escribe `routeTree.gen.ts`. De ahí salen los tipos de `<Link>` y `navigate`, y por eso el archivo se versiona y no se edita.
- **Condiciones de `exports` en Vite:** en desarrollo Vite resuelve la condición `development`, así que importa `@jarvis/*` desde `src/` sin compilarlos, igual que `tsx --conditions=development` en la API.
- **MSW:** intercepta `fetch` a nivel de red en los tests. El código real (api-client, Query, router) corre entero y solo cambia la respuesta.
- **`host: true` en Docker:** Vite escucha en `0.0.0.0`. Si escucha solo en `localhost`, el puerto publicado del contenedor no llega al servidor.

## Fuera de alcance

- Tema, fuentes, shadcn y Zod en español → tarea 5.
- Sesión, login, `onUnauthorized`, `errors.ts`, `RouteError`, `fixtures.ts` y el redirect definitivo de `/` → tarea 6.
- `AppShell` y permisos → tarea 7.
- Build de producción e imagen con Caddy → fase 4.

## Registro de implementación

### 4.1 — La app en el host

- **Archivos creados:** `apps/web/package.json`, `tsconfig.json` (solución), `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/router.tsx`, `src/routeTree.gen.ts` (generado), `src/routes/__root.tsx`, `routes/index.tsx`, `routes/estado.tsx`, `src/features/health/queries.ts`, `features/health/components/health-status.tsx`, `src/lib/api.ts`, `lib/query-client.ts` y `src/index.css`.
- **Archivos modificados:** `.prettierignore`, `pnpm-workspace.yaml` y `pnpm-lock.yaml`.
- **Desviaciones:**
  - **`verifyDepsBeforeRun: false`** en `pnpm-workspace.yaml` (acordado; ver «Decisiones»). Al reiniciarse, el contenedor de la API no arrancaba. Fallo latente desde la tarea 3.
  - **tsconfig:** solución con referencias a `tsconfig.app.json` (`src/`, tipos `vite/client`) y `tsconfig.node.json` (`vite.config.ts`, tipos `node`), sin `composite`. `typecheck` es `tsc -b`. Comprobado que `process` no se ve desde `src/`.
  - **`@types/node` (`^24`, como en la API)** en las devDependencies: lo necesita `vite.config.ts` (`process.env`), y la especificación no lo listaba.
  - **`createAppRouter(queryClient, history?)`:** el segundo parámetro, opcional, es para que `render.tsx` (4.3) pase `createMemoryHistory`.
  - **Devtools importados directamente en `__root.tsx`:** los dos paquetes se quedan vacíos fuera de `NODE_ENV=development`, así que no hace falta un `lazy` condicional.
  - **Loader de `/estado`:** `void context.queryClient.prefetchQuery(healthQuery)`, que lanza la petición sin esperarla y no lanza errores.
  - El detalle de «api: no responde» va entre paréntesis: `api: no responde (502)`.
- **Comprobado:** con `pnpm --filter @jarvis/web dev`, el proxy da `200 {ok, up}`, con Postgres parado `503 {error, down}` y con la API parada `502`. `/estado` sirve la página y se genera `routeTree.gen.ts`. `pnpm -r typecheck`, lint y test en verde. **No** se han comprobado en el navegador los textos de cada estado, la redirección de `/` ni el 404 (no tenía navegador a mano): conviene mirarlos.
- **Para la revisión:** `shouldRetry` trata como red cualquier error que no sea `ApiError`, también un fallo de código dentro de la `queryFn`. Es lo que pide la especificación.

### 4.2 — Docker

- **Archivos creados:** `apps/web/Dockerfile` y `apps/web/README.md`.
- **Archivos modificados:** `docker-compose.yml` (servicio `web`), `README.md` y `CLAUDE.md` raíz.
- **Desviaciones:** ninguna. Dos detalles:
  - El `Dockerfile` pone `NODE_ENV=development` en `dev`, como el de la API.
  - En el `README.md` raíz, además de lo pedido, `docs/` menciona la documentación de la web y hay una fila para los logs de la web. La frase final ya solo nombra `assistant` y `voice/`.
- **Sin polling:** Vite ve los cambios del host dentro del contenedor. Lo comprobé creando un módulo en el host, pidiéndolo a Vite desde el contenedor, cambiándolo y volviéndolo a pedir: llegó la versión nueva.
- **Comprobado:** `docker compose up -d --build -V` levanta `web`. Desde dentro del contenedor, `localhost:5173/api/health` da `{ok, up}` y la API registra la petición con `host: api:3000`, así que el proxy usa `API_PROXY_TARGET`. `pnpm -r typecheck`, lint y test en verde.
- **No comprobado desde el navegador del host:** había un `vite` del host (lanzado a mano) escuchando en el 5173 por IPv6, que atendía las peticiones a `localhost:5173` en lugar del contenedor. No lo paré porque no lo había lanzado yo. Falta mirar, con ese proceso parado, `/estado` en verde y la recarga al editar un componente.

### 4.3 — Lint y tests

- **Archivos creados:** `apps/web/src/test/setup.ts`, `test/server.ts`, `test/render.tsx`, `src/features/health/components/health-status.test.tsx` y `src/lib/query-client.test.ts`.
- **Archivos modificados:** `eslint.config.js` y `package.json` raíz (plugins), `apps/web/package.json` (scripts `lint` y `test`, dependencias de test), `apps/web/vite.config.ts` (bloque `test`), `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md` y `pnpm-lock.yaml`.
- **Desviaciones:**
  - **`onUnhandledFrame: 'error'` en vez de `onUnhandledRequest`:** msw 3 renombró la opción, y la antigua se ignoraba en silencio (solo la cazó `tsc`). Comprobado que una petición sin handler rompe el test.
  - **`only-throw-error` permite `Redirect` y `NotFoundError` de `@tanstack/router-core`** en el bloque de la web: el lint con tipos marcaba el `throw redirect(…)` de `routes/index.tsx`. Comprobado que sigue fallando con un `throw` de otra cosa.
  - **`test.env: { NODE_ENV: 'test' }`** en `vite.config.ts`: dentro del contenedor `NODE_ENV` es `development` (Dockerfile), Vitest no lo pisa y los devtools se montaban en los tests y rompían en jsdom (`matchMedia`), con los tests en verde pero el comando con error.
  - **`window.scrollTo` vacío en `setup.ts`:** el router hace scroll al navegar y jsdom avisaba «Not implemented» en cada test de ruta.
  - **Tipo de retorno escrito en `renderRoute`:** inferido, `tsc -b` daba TS2883 (no sabe nombrar un tipo interno de Testing Library).
  - **URL relativas:** el riesgo conocido no se dio; MSW resuelve `/api/health` contra el `location` de jsdom. Queda dicho en el comentario de `setup.ts`.
  - `@testing-library/dom` no se ha añadido: pnpm instala solo la dependencia par y se usa a través de `@testing-library/react`.
- **Versiones:** `vitest` `^5.1.0` (como el resto), `jsdom` `^31`, `@testing-library/react` `^16.3`, `@testing-library/jest-dom` `^8`, `msw` `^3`; en la raíz `eslint-plugin-react-hooks` `^7.1`, `@tanstack/eslint-plugin-query` `^5.108` y `@tanstack/eslint-plugin-router` `^1.162`.
- **Comprobado:** `pnpm -r typecheck`, `pnpm -r lint` y `pnpm -r test` en verde; los tests de la web también dentro del contenedor tras `docker compose up -d --build -V`, y el proxy del contenedor sigue respondiendo. Un `useState` dentro de un `if` da `react-hooks/rules-of-hooks` y una `queryFn` que usa `id` sin tenerlo en la clave da `@tanstack/query/exhaustive-deps` (archivo de prueba, ya borrado).
- **Para la revisión:** el bloque de lint de la web suma `globals.browser` a los `globals.node` del bloque general, así que el lint no avisa de `process` en `src/` (sí lo hace `tsc`). Los tests de `/estado` buscan el texto y comprueban que está en el `role="status"`.

### Mejoras de la revisión (R2 y R3)

- **Archivos modificados:** `features/health/components/health-status.tsx` (R3: el botón dice «comprobando…» mientras `isFetching`) y `health-status.test.tsx` (R2: `GET /api/health` → `502` sin cuerpo muestra «api: no responde (502)»).
- **Desviaciones:** ninguna. R1 sigue pendiente: es la comprobación manual en el navegador.
- **Comprobado:** `pnpm -r typecheck`, `pnpm -r lint` y `pnpm -r test` (web 8/8) en verde.

## Revisión

Resultado: lista para terminar.

Segunda vuelta: R2 y R3 aplicadas y correctas (el test del `502` cubre la rama «api: no responde» y el botón se deshabilita y dice «comprobando…» mientras `isFetching`); R1 comprobada por el usuario. Sin mejoras nuevas. `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (web 8/8, API 389, api-client 25) y `prettier --check` en verde.

Cumple la especificación, y las desviaciones están justificadas y documentadas. `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (web 7/7, API 389, api-client 25) y `prettier --check` en verde.

- [x] **R1 · recomendable · comprobación manual** (aceptada; la haces tú; comprobado por el usuario en el navegador) — Siguen sin mirarse en el navegador las comprobaciones de 4.1 y 4.2: los tres textos de `/estado`, `/` → `/estado`, una URL inventada → «no existe» y la recarga al editar un componente con el contenedor. Además, el 5173 del host lo sigue atendiendo un `vite` lanzado a mano (PID 15579), no el contenedor → pararlo y mirarlo en el navegador contra el servicio `web`. Es lo único que los tests no cubren (el proxy real y el HMR en Docker).
- [x] **R2 · opcional · `features/health/components/health-status.test.tsx`** — Sin test para la rama «api: no responde», que es la que más lógica tiene (detalle con `statusCode` o con el mensaje) → un caso con `GET /api/health` → `502` que espere «api: no responde (502)». Es la rama que se ve cuando la API se cae, y hoy un cambio en `describe` no rompería nada. (aceptada)
- [x] **R3 · opcional · `health-status.tsx:13`** — Al pulsar «comprobar de nuevo», el texto no cambia hasta que llega la respuesta. Si la respuesta es rápida, solo parpadea el botón → poner «comprobando…» en el botón mientras `isFetching`. Así se ve que la comprobación se ha hecho. (aceptada)
- [x] **R4 · opcional · trivial · `.prettierignore:7`** — `routeTree.gen.ts` ha quedado bajo el comentario «Docs escritos a mano» → separarlo con un comentario propio («Generado por el plugin del router»). (aceptada)
- [x] **R5 · opcional · trivial · `apps/web/README.md`, tabla de `/estado`** — La fila de «api: no responde» rompe la alineación de la tabla (Prettier no toca los `.md`) → realinear las columnas como en las otras tablas. (aceptada)

## Cierre

- **Documentado:** casi todo durante la implementación: `apps/web/CLAUDE.md` («Estructura», «Tests» y «Desarrollo»), `apps/web/README.md`, `apps/web/docs/rutas.md` (`estado.tsx` e `index.tsx` provisional), `README.md` raíz y «Estructura» del `CLAUDE.md` raíz. Al cerrar: `shouldRetry` en `apps/web/docs/datos.md`; en el `CLAUDE.md` raíz, el paso 3 de «Añadir una app o paquete» ahora dice «en cada servicio que lo use» y el comando de reconstruir recuerda el `pnpm install` del host (por `verifyDepsBeforeRun: false`); nota para la tarea 6 en `fase-2-plan.md`.
- **Deuda:** build de producción de la web y resolución de `@jarvis/*` en el build → `docs/deuda.md` (fase 4).
- **Pendiente para otras tareas:** tarea 5, tema en `index.css` (hoy solo `@import 'tailwindcss'`); tarea 6, redirect definitivo de `/`, `onUnauthorized`, `Register` de `meta` y `fixtures.ts`.
