# Tarea 6 — Login y sesión

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

La web exige sesión: `/login` con Lavi (`AuthLayout`), `GET /auth/me` como única fuente de la sesión, `/gestion` protegida (sin sesión → login y vuelta a donde ibas), cualquier `401` → login, y logout. Además, la vía única de errores (`lib/errors.ts`, `onError` de las cachés de Query, `RouteError`) que usarán todas las pantallas.

Guías que aplican (leerlas antes de implementar y revisar): `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md` («Sesión y guardas», «Login y logout», «404 y errores de ruta»), `apps/web/docs/datos.md` («Errores: una sola vía», «Consultas», «Mutaciones»), `apps/web/docs/formularios.md` y `apps/web/docs/diseno.md` («Maquetación propia», «Errores en formularios», «Error de ruta», «Carga», «Textos»). Contrato: `docs/api-contrato.md` («Autenticación»).

## Decisiones

- **Las guías ya fijan casi todo** (guarda en `beforeLoad`, `sessionQuery` con `meta.handles401`, `onUnauthorized`, `redirect` del mismo origen, logout con `clear()`): esta tarea las sigue y solo añade lo de abajo.
- **Contenido provisional de `/gestion`** — `gestion/route.tsx` pinta un layout mínimo (una línea arriba con «nombre · rol» y el botón «salir», y el `<Outlet>`) y `gestion/libros/index.tsx` es un `PageHeader` «~/libros» con «llega en la tarea 9». La tarea 7 cambia el layout por `AppShell` (reutilizando `useLogout`) y la 9 la página. Así se puede entrar, ver quién eres y salir sin adelantar trabajo de la 7.
- **`StatusBar` mínima ya** — `status-bar.tsx` solo con `mode`; la tarea 7 le añade «solo lectura» y «usuario · rol». Evita un pie provisional que luego haya que borrar.
- **`redirectToLogin(router)` en `router.tsx`, usada por `main.tsx` y por `renderRoute()`** — el `queryClient` necesita saber qué hacer ante un `401` (navegar), pero el router se crea después y con ese `queryClient` en su contexto. Se resuelve con una función que cierra sobre la variable `router` (`onUnauthorized: () => redirectToLogin(router)`), que ya existe cuando llega el primer `401`. Ponerla en un sitio compartido hace que el test del `401` pruebe el mismo código que la app, no una copia.
- **`createQueryClient({ onUnauthorized, retry? })`** — `retry` por defecto `shouldRetry`; los tests pasan `false` (un `503` no espera a los reintentos). `renderRoute()` deja de construir su propio `QueryClient`.
- **El mensaje del `401` del login es de la web** («Email o contraseña incorrectos», el del diseño), no el `message` de la API («Credenciales incorrectas»): el `401` del login es siempre lo mismo y así sale como en el canvas.
- **El destino tras el login (`loginDestination`) nunca es `/login`** — además de exigir el mismo origen: con sesión, `/login?redirect=/login` redirigiría a sí mismo sin fin.
- **Si el logout falla** (`503`, red), aviso global y te quedas: si se vaciara la caché igualmente, la cookie seguiría viva y el login te devolvería dentro.
- **Tests de rutas en `features/session/`**, no en `src/routes/`: el plugin del router trataría el archivo de test como una ruta.

## Especificación

### Errores (`src/lib/errors.ts`)

- `isApiError(error: unknown, status?: number): error is ApiError` — `ApiError` y, si se pasa, con ese `statusCode`.
- `errorMessage(error: unknown): string` — `400`/`404`/`409`: el `message` de la API; `403`: «No tienes permiso para esto»; `503` y lo que no es `ApiError` (fallo de red, `TypeError` de `fetch`): «Jarvis no responde, prueba en un momento»; el resto (`500`…): «Algo ha fallado».

### `queryClient` (`src/lib/query-client.ts`)

- `createQueryClient({ onUnauthorized, retry = shouldRetry })`.
- `QueryCache.onError(error, query)`: si es `401` y no es (`query.meta?.handles401 && query.state.data === undefined`) → `onUnauthorized()`. Otros errores: nada (van al `errorComponent`).
- `MutationCache.onError(error, _vars, _ctx, mutation)`: `401` sin `mutation.meta?.handles401` → `onUnauthorized()`; `401` con él → nada; cualquier otro error sin `meta.handlesErrors` → `toast.error(errorMessage(error))`.
- `Register` de `@tanstack/react-query` con `queryMeta: { handles401?: boolean }` y `mutationMeta: { handles401?: boolean; handlesErrors?: boolean }` (como en `datos.md`).

### Router (`src/router.tsx`)

- `redirectToLogin(router)`: si `router.state.location.pathname === '/login'`, nada; si no, `queryClient.clear()` (el del contexto del router) y `router.navigate({ to: '/login', search: { redirect: router.state.location.href } })`.
- `defaultErrorComponent: RouteError`.
- `main.tsx`: `const queryClient = createQueryClient({ onUnauthorized: () => redirectToLogin(router) })` y después el `router`.

### Sesión (`src/features/session/`)

- `queries.ts`:
  - `sessionQuery = queryOptions({ queryKey: ['session'], queryFn: api.auth.me, meta: { handles401: true } })`.
  - `useSession()`: `useSuspenseQuery(sessionQuery).data.user` (`AuthUser`). Solo se usa bajo `/gestion`, donde la guarda ya la ha cargado.
  - `useLogin()`: `mutationFn: api.auth.login`, `meta: { handles401: true, handlesErrors: true }`, `onSuccess: ({ user }) => queryClient.setQueryData(sessionQuery.queryKey, { user })`.
  - `useLogout()`: `mutationFn: api.auth.logout`; `onSuccess`: `queryClient.clear()` y `navigate({ to: '/login' })`. Errores por la vía global (aviso).
- `login-destination.ts`: `loginDestination(redirect: string | undefined): string` — `new URL(redirect, location.origin)`; si el origen es el mismo y el `pathname` no es `/login`, devuelve `pathname + search + hash`; si no (o sin `redirect`), `/gestion/libros`. Cualquier excepción de `new URL` → `/gestion/libros`.
- `login-form.ts`: `LoginFormSchema = LoginRequestSchema` (de `@jarvis/schemas`; reutiliza su `EmailSchema`, que recorta y pasa a minúsculas). Sin conversiones.
- `components/login-page.tsx` (`LoginPage`): `AuthLayout` con el bocadillo de Lavi «¡Hola! ¿Quién eres?» (tras un `401`, «Mmm… no te reconozco. ¿Lo intentas otra vez?»), `h1` «iniciar sesión», `LoginForm` y la nota «¿Sin cuenta? Pídesela a quien administra Jarvis en casa.» (12 px, `muted-foreground`).
- `components/login-form.tsx` (`LoginForm`): `Panel` variante `active` (o el mismo borde/fondo) con `form`; campos «email» (`type="email"`, `autoComplete="username"`) y «contraseña» (`type="password"`, `autoComplete="current-password"`); botón `Button` primario a todo el ancho «entrar ⏎» (`entrando…` y deshabilitado mientras envía). Al enviar, `mutateAsync`:
  - bien → `navigate({ href: loginDestination(search.redirect) })`;
  - `401` → `setError('root.server', { message: 'Email o contraseña incorrectos' })` y avisa a la página para cambiar el bocadillo;
  - `400` → `root.server` con el `message`;
  - otro → `toast.error(errorMessage(error))`.
  El error `root.server` en la caja `role="alert"` encima del botón (`diseno.md`).

### Rutas

- `routes/index.tsx`: `redirect` a `/gestion/libros` (quitar el comentario de provisional).
- `routes/login.tsx`: `validateSearch` `{ redirect: z.string().optional().catch(undefined) }`; `beforeLoad`: `ensureQueryData(sessionQuery)`; si va bien → `throw redirect({ href: loginDestination(search.redirect) })`; `401` → sigue al formulario; otro error → se relanza (`RouteError`). Componente: `LoginPage`.
- `routes/gestion/route.tsx`: `beforeLoad` como en `rutas.md` (`401` → `redirect({ to: '/login', search: { redirect: location.href } })`, otro error se relanza, si va bien `return { user }`). Componente provisional: línea superior con `useSession()` («nombre · rol») y `Button` `outline` «salir» (`useLogout`, «saliendo…» mientras), y `<Outlet>`. Comentario: lo sustituye `AppShell` en la tarea 7.
- `routes/gestion/index.tsx`: `redirect` a `/gestion/libros`.
- `routes/gestion/libros/index.tsx`: provisional, `PageHeader` «~/libros» y «llega en la tarea 9» en `muted-foreground`.

### Componentes

- `components/layout/auth-layout.tsx` (`AuthLayout({ bubble, children })`): columna de alto completo; centro de 520 px como máximo con relleno, `LaviSprite` con `bubble` y luego `children` (gap 24 px); abajo `StatusBar mode="login"`.
- `components/layout/status-bar.tsx` (`StatusBar({ mode })`): `footer` con borde superior, 12 px `muted-foreground`, relleno `8px 16px`; el modo en mayúsculas entre guiones («-- LOGIN --») en `strong` y 700. La tarea 7 lo amplía.
- `components/route-error.tsx` (`RouteError`, `ErrorComponentProps`): `Panel` con `errorMessage(error)` y `Button` `outline` «reintentar», que llama a `reset()` del `useQueryErrorResetBoundary()` y a `router.invalidate()`.
- Muestrario: secciones de `StatusBar` y `RouteError` (con un `ApiError` `503` de ejemplo). `AuthLayout` se revisa en `/login`.

### Tests: soporte

- `src/test/fixtures.ts`: `adminUser`, `adultUser`, `guestUser` (`AuthUser`).
- `src/test/server.ts`: handler por defecto `GET /api/auth/me` → `200 { user: adultUser }`.
- `src/test/render.tsx`: `renderRoute(path)` usa `createQueryClient({ onUnauthorized: () => redirectToLogin(router), retry: false })`; el `queryClient` sigue accesible por `router.options.context.queryClient`.

### Dependencias

`react-hook-form`, `@hookform/resolvers` y, de desarrollo, `@testing-library/user-event` en `apps/web`. Tras `pnpm install`, `docker compose up -d --build -V`.

### Documentación

- `apps/web/docs/datos.md` y `rutas.md`: `redirectToLogin` en `router.tsx` (en vez de «`main.tsx` define…»), `retry` de `createQueryClient`, `loginDestination` (y que nunca devuelve `/login`), el mensaje fijo del `401` del login, logout fallido → aviso y te quedas.
- `apps/web/docs/diseno.md`: `StatusBar` llega en la 6 (mínima) y la 7 la completa.
- `apps/web/CLAUDE.md`: estructura (`status-bar` en 6 y 7, `features/session` con lo de arriba, `redirectToLogin`, `render.tsx` con `createQueryClient`) y que los tests de rutas van en la feature, no en `src/routes/`.
- `docs/web.md`: el paso 2 del arranque si cambia la forma de pasar `onUnauthorized`.

## Archivos

- `apps/web/package.json`, `pnpm-lock.yaml` — modificar: dependencias (6.2).
- `apps/web/src/lib/errors.ts` + `errors.test.ts` — crear (6.1).
- `apps/web/src/features/session/queries.ts` — crear (6.1: `sessionQuery`, `useSession`; 6.2: `useLogin`, `useLogout`).
- `apps/web/src/features/session/login-destination.ts` + `.test.ts` — crear (6.1).
- `apps/web/src/features/session/session-routes.test.tsx` — crear (6.1; 6.2 y 6.3 añaden casos).
- `apps/web/src/routes/index.tsx` — modificar (6.1).
- `apps/web/src/routes/login.tsx` — crear (6.1 con página mínima; 6.2 con `LoginPage`).
- `apps/web/src/routes/gestion/route.tsx`, `gestion/index.tsx`, `gestion/libros/index.tsx` — crear (6.1; «salir» en 6.2).
- `apps/web/src/routeTree.gen.ts` — regenerado.
- `apps/web/src/test/fixtures.ts` — crear; `src/test/server.ts` — modificar (6.1).
- `apps/web/src/features/session/login-form.ts`, `components/login-form.tsx`, `components/login-page.tsx` — crear (6.2).
- `apps/web/src/components/layout/auth-layout.tsx`, `status-bar.tsx` — crear (6.2).
- `apps/web/src/lib/query-client.ts` + `query-client.test.ts` — modificar (6.3).
- `apps/web/src/router.tsx`, `src/main.tsx`, `src/test/render.tsx` — modificar (6.3).
- `apps/web/src/components/route-error.tsx` — crear (6.3).
- `apps/web/src/features/showcase/components/showcase-page.tsx` — modificar (6.2 `StatusBar`, 6.3 `RouteError`).
- `apps/web/docs/datos.md`, `rutas.md`, `diseno.md`, `apps/web/CLAUDE.md`, `docs/web.md` — modificar (6.3).

## Subtareas

- [x] **6.1 — Sesión y guarda:** `errors.ts`, `sessionQuery`/`useSession`, `loginDestination`, rutas `/`, `/login` (`beforeLoad` y una página mínima con el título), `/gestion` (guarda y layout provisional sin «salir»), `/gestion/libros` provisional, fixtures y handler de `/auth/me`. Tests: `errorMessage`, `loginDestination`, sin sesión → login con `redirect`, `/login` con sesión → destino.
- [x] **6.2 — Formulario de login y logout:** dependencias, `useLogin`/`useLogout`, `LoginForm`, `LoginPage`, `AuthLayout`, `StatusBar` mínima, «salir» en el layout provisional, muestrario. Tests: login bien (a `redirect` y sin él), `401` en el formulario, logout.
- [x] **6.3 — `401` global y errores de ruta:** `createQueryClient({ onUnauthorized, retry })` con `onError` y `Register`, `redirectToLogin`, `defaultErrorComponent: RouteError`, `main.tsx` y `renderRoute()`, muestrario y documentación. Tests: `onError` del `queryClient`, `401` al refrescar → login.

## Tests

Obligatorios (plan de la fase, auth):

- [x] **(oblig.)** sin sesión (`/auth/me` → `401`), `/gestion/libros` → `/login?redirect=/gestion/libros` con el formulario a la vista.
- [x] **(oblig.)** con sesión en `/gestion/libros`, `/auth/me` pasa a `401` y se refresca la sesión (`invalidateQueries(['session'])`) → `/login?redirect=/gestion/libros`.
- [x] **(oblig.)** `onError` del `queryClient` (unitario, `onUnauthorized` espía): consulta con `401` → llama; consulta `handles401` sin datos → no llama; consulta `handles401` con datos → llama; mutación con `401` → llama; mutación `handles401` → no llama; error que no es `401` → no llama.

Además:

- [x] `loginDestination`: `undefined` → `/gestion/libros`; `/gestion/libros/abc?x=1` → igual; `//otro.com`, `/\otro.com`, `https://otro.com/x` → `/gestion/libros`; `/login?redirect=/x` → `/gestion/libros`.
- [x] `errorMessage`: `400`/`404`/`409` → su `message`; `403` → «No tienes permiso para esto»; `503` y `TypeError` → «Jarvis no responde, prueba en un momento»; `500` → «Algo ha fallado».
- [x] con sesión, `/login?redirect=/gestion/libros` → `/gestion/libros`.
- [x] login correcto en `/login?redirect=/estado` → `/estado` (una ruta que ya existe y no es la de por defecto); sin `redirect` → `/gestion/libros` y se ve «nombre · rol» sin volver a pedir `/auth/me`.
- [x] login con `401` → caja `role="alert"` «Email o contraseña incorrectos», bocadillo cambiado y sigue en `/login`.
- [x] «salir» → `POST /auth/logout` y `/login`; volver a `/gestion/libros` pide otra vez la sesión (la caché se vació).

## Conceptos nuevos

- **Guarda de ruta (`beforeLoad`):** se ejecuta antes de cargar la ruta y sus hijas; puede lanzar `redirect()` o devolver datos que quedan en el contexto de las hijas. Es el sitio de «sin sesión no entras».
- **Redirección abierta:** aceptar cualquier `redirect` de la URL permite enlaces a nuestra web que acaban en otra (p. ej. un login falso). Se acepta solo si `new URL(...)` da el mismo origen.
- **Vía única de errores:** `onError` de `QueryCache` y `MutationCache` ve todos los errores; `meta` marca las excepciones (el `401` del login no es «sesión caducada»).
- **Dependencia circular resuelta con un cierre:** el `queryClient` recibe una función que usa `router`, que se crea después; cuando la función se ejecuta, `router` ya existe.
- **Error boundary de ruta y reset de Query:** `errorComponent` atrapa el error de la ruta; «reintentar» limpia el error de la consulta (`useQueryErrorResetBoundary`) y vuelve a ejecutar el loader (`router.invalidate()`).

## Fuera de alcance

- `AppShell`, `TopNav`, menú de sesión, `StatusBar` completa, permisos por rol: tarea 7.
- Listado de libros real: tarea 9.
- Límite de intentos de login: ya en `docs/deuda.md` (fase 4).

## Registro de implementación

### 6.1 — Sesión y guarda

- **Archivos creados:** `src/lib/errors.ts` + `errors.test.ts`, `src/features/session/queries.ts` (`sessionQuery`, `useSession`), `login-destination.ts` + `.test.ts`, `session-routes.test.tsx`, `src/routes/login.tsx`, `src/routes/gestion/route.tsx`, `gestion/index.tsx`, `gestion/libros/index.tsx`, `src/test/fixtures.ts`.
- **Modificados:** `src/routes/index.tsx` (redirect a `/gestion/libros`), `src/test/server.ts` (handler por defecto de `/api/auth/me` con `adultUser`), `src/routeTree.gen.ts` (regenerado).
- **Sin desviaciones de la especificación.** Detalles a mirar:
  - El layout provisional de `/gestion` muestra el rol tal cual viene (`Luis · adult`), sin traducirlo: la etiqueta en español es cosa de la `StatusBar`/menú de la tarea 7.
  - La página mínima de `/login` es un `PageHeader` `hero` «iniciar sesión» dentro de `login.tsx`; la 6.2 la sustituye por `LoginPage`.
  - Además de los tests de la lista, `session-routes.test.tsx` comprueba que con sesión se ve `/gestion/libros` y «nombre · rol»; `loginDestination` también prueba que conserva el `hash`.
  - Los tests de rutas usan aún el `QueryClient` propio de `renderRoute()` (sin `onError`): pasa a `createQueryClient` en la 6.3.

### 6.2 — Formulario de login y logout

- **Archivos creados:** `src/features/session/login-form.ts`, `components/login-form.tsx`, `components/login-page.tsx`, `src/components/layout/auth-layout.tsx`, `status-bar.tsx`.
- **Modificados:** `apps/web/package.json` y `pnpm-lock.yaml` (`react-hook-form`, `@hookform/resolvers`, `@testing-library/user-event`; contenedores reconstruidos con `-V`), `features/session/queries.ts` (`useLogin`, `useLogout`), `routes/login.tsx` (`LoginPage`; fuera la página mínima), `routes/gestion/route.tsx` (botón «salir»), `features/showcase/components/showcase-page.tsx` (sección «barra de estado»), `features/session/session-routes.test.tsx` (4 casos nuevos y el campo «email» a la vista en el de sin sesión).
- **Desviaciones y detalles a mirar:**
  - El formulario lleva el borde y el fondo del `Panel` `active` en el propio `<form>`, sin usar `Panel`: este exige un título de cabecera y el login no tiene ninguno más allá del `h1` (la especificación lo permitía: «o el mismo borde/fondo»).
  - `noValidate` en el `<form>`: sin él, el navegador bloquearía el envío con su globo nativo para un email mal escrito y no saldría el error de Zod en español bajo el campo. Los errores de campo siguen `diseno.md` (`aria-invalid`, `aria-describedby`, 12 px `destructive`).
  - `onSubmit={(event) => void onSubmit(event)}`: lo pide `no-misused-promises`; la promesa de `handleSubmit` no rechaza porque los errores se tratan dentro.
  - `useLogout` hace `clear()` **antes** de `navigate`: al revés, el `beforeLoad` de `/login` encontraría la sesión en caché y devolvería a `/gestion`. El `onSuccess` devuelve la navegación, así «saliendo…» dura hasta llegar a `/login`.
  - `useSearch({ from: '/login' })` en `LoginForm` para leer `redirect`, en vez de pasarlo como prop desde la ruta.
  - Test de logout: volver a `/gestion/libros` pide `/auth/me` dos veces (la guarda de `/gestion` y, tras su `redirect`, la de `/login`), así que se comprueba que aumenta, no un número exacto.
  - El `meta` de `useLogin` aún no está tipado (`Register` llega en la 6.3), y sin `onError` global los `handles401`/`handlesErrors` todavía no cambian nada.

### 6.3 — `401` global y errores de ruta

- **Archivos creados:** `src/components/route-error.tsx`.
- **Modificados:** `src/lib/query-client.ts` (`createQueryClient({ onUnauthorized, retry })`, `onError` de `QueryCache` y `MutationCache`, `Register` del `meta`) + `query-client.test.ts` (8 casos de `onError`), `src/router.tsx` (`redirectToLogin`, `defaultErrorComponent: RouteError`), `src/main.tsx`, `src/test/render.tsx` (usa `createQueryClient` y `redirectToLogin`), `features/session/session-routes.test.tsx` (3 casos), `features/showcase/components/showcase-page.tsx` (sección «error de ruta»), `apps/web/docs/datos.md`, `rutas.md`, `diseno.md`, `apps/web/CLAUDE.md`, `docs/web.md`.
- **Sin desviaciones de la especificación.** Detalles a mirar:
  - Tests unitarios de `onError` con un `QueryClient` real: consultas con `fetchQuery` y mutaciones con `MutationObserver` (sin montar componentes). Además de los 6 obligatorios, prueban el aviso (`toast.error` espiado): mutación con `403` → «No tienes permiso para esto»; con `handlesErrors` → sin aviso; consulta con error → sin aviso.
  - Casos de ruta añadidos además del obligatorio: `/auth/me` con `503` → `RouteError` y «reintentar» lo recupera; logout con `503` → aviso y se queda en `/gestion/libros` (lo que la 6.2 dejó preparado y ahora funciona por la vía global).
  - `RouteError` pinta su propio `<main>` con el relleno de las páginas (como el `NotFound` de `__root.tsx`), porque sustituye a una página. En el muestrario queda un `main` dentro de otro; solo en desarrollo.
  - Título del `Panel` de `RouteError`: «error» (el `Panel` exige uno y la guía no lo fija).
  - `redirectToLogin` lanza `router.navigate` sin esperar (`void`): `onUnauthorized` es síncrono.
  - `retry` de `createQueryClient` tipado como `false | typeof shouldRetry`.

### Mejoras de la revisión (R1)

- **Modificados:** `features/session/session-routes.test.tsx` (casos `400` y `503` del formulario de login), `src/test/setup.ts` (`toast.dismiss()` en el `afterEach`).
- **Desviación:** el cambio en `setup.ts` no estaba en R1. `sonner` 2 guarda los avisos en su módulo y cada `Toaster` nuevo vuelve a pintar los que siguen activos, así que el aviso del caso `503` aparecía también en el test siguiente («si falla, avisa y se queda» del logout) y lo rompía por texto repetido. Descartarlos entre tests deja cada uno aislado.
- R2 y R3 ya estaban aplicadas.

## Revisión

Resultado: lista para terminar (typecheck, lint y 41 tests en verde; la especificación y los tests obligatorios se cumplen; comprobado aparte que el logout no provoca un `/auth/me` de más: `me, logout, me` y `/login`).

Segunda vuelta: R1 aplicada (casos `400` y `503` del formulario) y bien resuelto el `toast.dismiss()` de `setup.ts`, que hacía falta para aislar los avisos entre tests; R2 y R3 correctas. Sin propuestas nuevas: typecheck, lint y 43 tests en verde (estables en tres ejecuciones).

- [x] **R1 · recomendable · `apps/web/src/features/session/session-routes.test.tsx:114`** (aceptada) — Las ramas `400` (→ `root.server` con el `message` de la API) y «otro error» (→ aviso) de `LoginForm` no tienen test → añadir dos casos: `400` con `message` → caja `role="alert"` con ese texto y el bocadillo sin cambiar; `503` → aviso «Jarvis no responde…» y sigue en `/login`. Son las únicas ramas del formulario sin cubrir y un cambio en ellas pasaría desapercibido.
- [x] **R2 · opcional · trivial · `apps/web/src/lib/query-client.ts:13`** (aceptada) — `shouldRetry` usa `error instanceof ApiError` cuando ya existe `isApiError` → `return !isApiError(error) || error.statusCode === 503;` y quitar el import de `ApiError`. Una sola forma de preguntar por el tipo de error en el archivo.
- [x] **R3 · opcional · trivial · `apps/web/src/test/render.tsx:8`** (aceptada) — `type AppRouter = ReturnType<typeof createAppRouter>` está repetido de `router.tsx:20` → exportarlo desde `router.tsx` e importarlo en `render.tsx`. Evita la copia.

## Cierre

- **Documentado durante la implementación:** `apps/web/CLAUDE.md` (estructura de `session`, `redirectToLogin`, `createQueryClient`, tests de rutas en la feature), `apps/web/docs/datos.md` (`retry` de `createQueryClient`, `redirectToLogin`, mensaje fijo del `401` del login, logout fallido), `rutas.md` (`loginDestination`, nunca `/login`, orden `clear()` → `navigate` del logout, `defaultErrorComponent`), `diseno.md` (`StatusBar` en 6 y 7) y `docs/web.md` (paso 2 del arranque y la dependencia circular).
- **Al cerrar:** `apps/web/README.md` con «Iniciar sesión» (usuarios de desarrollo de `db:seed` y `db:sample`); «Notas» de `fase-2-plan.md`: fuera la de la tarea 6, nueva para las tareas 7 y 9.
- **Pendiente para otras tareas:** la 7 sustituye el layout provisional de `/gestion` por `AppShell` (reutilizando `useSession`/`useLogout`, con el rol traducido) y completa `StatusBar`; la 9, la página provisional de `/gestion/libros`. Sin deuda nueva.
