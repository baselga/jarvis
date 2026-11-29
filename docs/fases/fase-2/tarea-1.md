# Tarea 1 — Arquitectura de la web

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

Dejar escrita la arquitectura de `apps/web` antes de programarla: `docs/web.md` (para el usuario, como `docs/backend.md`) y `apps/web/CLAUDE.md` con guías por tema en `apps/web/docs/` (para programar). Las tareas 3–16 siguen lo que fija aquí y lo actualizan si algo cambia. Sin código.

## Decisiones

- **`apps/web/CLAUDE.md` corto + guías por tema** (`rutas.md`, `datos.md`, `formularios.md`; `diseno.md` llega en la tarea 2), con la tabla «si vas a tocar… lee», como en la API — las skills ya saben leer guías y cada tarea lee solo lo suyo.
- **Carpetas por funcionalidad:** `features/<tema>/` junta consultas, mutaciones, componentes y esquemas de formulario; `routes/` solo con archivos de ruta finos — mismo criterio que los módulos de la API: lo de un tema, junto.
- **Datos con loader + `useSuspenseQuery`:** el `loader` pide (`ensureQueryData`) antes de pintar y el componente lee con `useSuspenseQuery` — las peticiones salen en paralelo al navegar (o al pasar el ratón por un enlace), y carga/error se resuelven una vez por ruta, no en cada componente. Lo secundario (combobox, búsquedas en un diálogo) usa `useQuery`.
- **URLs en español, search params con los nombres de la API, código en inglés:** `/gestion/libros?q=…&authorId=…&page=2`. `page` (desde 1) en la URL; se convierte a `limit`/`offset` al pedir. `/` redirige a `/gestion/libros` hasta la fase 3.
- **Invalidar por recurso, sin actualizaciones optimistas:** claves jerárquicas que empiezan por el recurso (`['books', 'list', query]`) y cada mutación invalida su recurso y los que muestran sus datos — con datos de una casa, pedir algo de más no se nota y nunca queda una pantalla desfasada por olvidar una clave.
- **Errores tratados por código en un solo sitio** (`QueryCache`/`MutationCache` + `lib/errors.ts`), y reintentos solo para `503` y fallos de red — por defecto TanStack Query reintenta 3 veces cualquier error, también un `404`.
- **Tests de la web con MSW** — intercepta `fetch` en la red, así el test ejercita el api-client, Query y el router reales; solo cambia la respuesta.
- **La sesión es una consulta (`['session']` → `GET /auth/me`)**: el `beforeLoad` de `/gestion` la asegura (guarda de rutas) y los componentes la leen con `useSession()`. No se copia a otro estado.
- **El `401` lleva al login por una sola vía** (`onUnauthorized` inyectado en `createQueryClient`), salvo donde el `401` significa otra cosa (el login: credenciales malas) — marcado con `meta`.

## Especificación

Todo en español, siguiendo el estilo de `docs/backend.md` y `apps/api/CLAUDE.md` (frases cortas, el porqué en una línea, rutas de archivo concretas). Lo que aún no existe se escribe en presente, como convención a seguir; cada guía empieza con «Léela si…».

### `apps/web/CLAUDE.md` — lo que vale siempre

1. **Qué es:** web de gestión (React + Vite + TanStack Router y Query + Tailwind v4 + shadcn/ui). Conoce la API por `docs/api-contrato.md` y `docs/dominio.md`, nunca leyendo `apps/api`. Tipos desde `@jarvis/schemas`; peticiones solo con `@jarvis/api-client`.
2. **Tabla «Si vas a tocar… lee»:** rutas, search params, sesión, guardas, 404 → `docs/rutas.md`; consultas, mutaciones, invalidación, errores de la API → `docs/datos.md`; formularios → `docs/formularios.md`; aspecto, componentes, patrones de interfaz → `docs/diseno.md` (tarea 2). Una pantalla nueva suele necesitar `rutas.md` + `datos.md` (+ `formularios.md` si edita).
3. **Estructura** (anotar en qué tarea aparece cada pieza):
   ```
   src/main.tsx          Arranque: importa lib/zod.ts, crea queryClient y router, monta providers y <Toaster>.
   src/router.tsx        createRouter({ routeTree, context: { queryClient }, defaultPreload: 'intent' }) y `Register`.
   src/routeTree.gen.ts  Generado por el plugin de Vite. Versionado; fuera de Prettier y ESLint. No se edita.
   src/routes/           Rutas por ficheros (segmentos en español). Finas: params, validateSearch, beforeLoad,
                         loader y la página, que compone componentes de features/.
   src/features/<tema>/  session, books, catalog, loans, readings, users, account.
                         queries.ts (queryOptions + hooks de mutación), components/, <x>-form.ts (esquema de
                         formulario y conversión a la petición), search.ts (esquema de search params si se comparte).
   src/components/ui/    shadcn (generado y retocado; kebab-case como lo genera shadcn).
   src/components/layout/ Maquetación propia: AuthLayout, AppShell, TopNav, StatusBar, Sidebar, Panel, PageHeader.
   src/components/       Otros compartidos propios (combobox, confirmación, estado vacío, error de ruta).
   src/lib/              api.ts (instancia del cliente), query-client.ts, errors.ts, permissions.ts, zod.ts, utils.ts (cn).
   src/test/             setup.ts, server.ts (MSW), render.tsx (helpers), fixtures.ts (usuarios por rol).
   src/index.css         Tailwind y tema (@theme), según diseno.md.
   ```
4. **Tabla «cada estado en su sitio»:** datos del servidor → TanStack Query · sesión → la consulta `['session']` · filtros, página, pestaña, recurso abierto → URL (search params / params) · formularios → react-hook-form · interfaz local (diálogo abierto, fila en edición) → `useState` · avisos → Sonner (`toast`). Regla: no copiar datos de una consulta a `useState` salvo como valores iniciales de un formulario. Sin librería de estado global; se añade solo si aparece estado del cliente compartido entre partes lejanas que no encaje (candidatos: chat en la fase 3, voz en la 6).
5. **Reglas que valen siempre:**
   - Imports directos al archivo, sin `index.ts` que reexporten. Una feature puede importar `queries.ts` de otra; los componentes compartidos van a `components/`.
   - Enlaces y navegación tipados (`<Link to="/gestion/libros/$bookId" params={{ bookId }}>`), nunca URLs armadas a mano.
   - Permisos en la interfaz: `can(role, action)` de `lib/permissions.ts` (tarea 7), espejo de la tabla de `dominio.md`; lo que el rol no puede hacer se **oculta**, no se deshabilita. Es cosmético: quien decide es la API. Acciones propuestas: `library:write`, `readings:write-own`, `account:edit`, `users:manage` (la tarea 7 puede ajustarlas y actualiza esto).
   - Navegadores modernos (regla del `CLAUDE.md` raíz), solo tema oscuro.
6. **Nombres:** archivos en kebab-case (también componentes: `book-table.tsx` exporta `BookTable`); segmentos de URL en español; identificadores en inglés; textos de la interfaz y comentarios en español. Factorías de consultas `<recurso>Queries` (`bookQueries.list(…)`, `bookQueries.detail(id)`); hooks de mutación `use<Verbo><Recurso>` (`useCreateBook`, `useReturnLoan`); esquemas de formulario `<X>FormSchema` en `features/<tema>/<x>-form.ts`.
7. **Tests:** Vitest + Testing Library + MSW, archivo junto al código (`*.test.ts(x)`). MSW con `onUnhandledRequest: 'error'` y handlers por defecto en `test/server.ts`; cada test sobrescribe con `server.use(…)`. `QueryClient` nuevo por test con `retry: false`. Buscar por rol y texto accesible (`getByRole`, `getByLabelText`), sin snapshots. Qué se prueba: lo que fija el plan (tareas 6 y 7) y lógica pura que lo merezca. Ejecutar: `pnpm --filter @jarvis/web test`.
8. **Desarrollo:** servicio `web` en Compose (Vite en `:5173`); el proxy reenvía `/api/*` a `API_PROXY_TARGET` quitando el prefijo (`http://api:3000` en Docker, `http://localhost:3000` desde el host). Lint con `eslint-plugin-react-hooks` y `@tanstack/eslint-plugin-query` (avisa de dependencias que faltan en la clave). Esto lo monta la tarea 4.

### `apps/web/docs/rutas.md` — router, URL y sesión

- **Árbol de rutas** (segmentos en español; `route.tsx` = layout de la carpeta):
  ```
  __root.tsx                       createRootRouteWithContext<{ queryClient }>; notFoundComponent global
  index.tsx                        → redirect /gestion/libros (hasta la fase 3)
  login.tsx                        search { redirect? }; con sesión → redirect a destino
  gestion/route.tsx                beforeLoad: sesión (ver abajo); AppShell + <Outlet>
  gestion/index.tsx                → redirect /gestion/libros
  gestion/libros/index.tsx         listado (search: q, authorId, genreId, sagaId, loaned, page)
  gestion/libros/nuevo.tsx         alta
  gestion/libros/$bookId/index.tsx ficha
  gestion/libros/$bookId/editar.tsx edición
  gestion/catalogo/index.tsx       → redirect autores
  gestion/catalogo/autores.tsx     una ruta fina por tipo que pasa su configuración a la
  gestion/catalogo/generos.tsx     pantalla genérica de features/catalog (search tipado por
  gestion/catalogo/sagas.tsx       ruta, sin parámetro dinámico que validar)
  gestion/lecturas.tsx             search { scope: 'mine' | 'house', page }
  gestion/usuarios.tsx             solo admin
  gestion/cuenta.tsx               no para invitado
  ```
- **Search params:** `validateSearch` con un esquema Zod (Zod 4 implementa Standard Schema: se pasa tal cual, sin adaptador). Cada campo con `.catch()` para que una URL mal escrita caiga en el valor por defecto en vez de romper la página; `page` con `z.coerce.number().int().min(1).catch(1)`. Los valores por defecto no se escriben en la URL (`stripSearchParams`). Nombres de la API (`q`, `authorId`, `genreId`, `sagaId`, `loaned`); los que solo son de la interfaz, en inglés (`page`, `scope`).
- **De la URL a la consulta:** una función por listado (`toBookListQuery(search)`) calcula `limit = PAGE_SIZE` (50, el de la API) y `offset = (page - 1) * PAGE_SIZE`, y quita lo vacío. `loaderDeps` devuelve solo lo que usa el loader.
- **Cambiar filtros:** `navigate({ search: (prev) => ({ ...prev, authorId, page: undefined }) })`: todo cambio de filtro vuelve a la página 1. La caja de búsqueda tiene su texto en `useState` y escribe `q` en la URL con 300 ms de espera y `replace: true` (no llena el historial con cada letra).
- **Loader:** `loader: ({ context, deps }) => context.queryClient.ensureQueryData(bookQueries.list(toBookListQuery(deps)))`; varias consultas con `Promise.all`. El componente usa `useSuspenseQuery` con las mismas opciones. Mientras carga la siguiente ruta se sigue viendo la actual; `pendingComponent` solo aparece si tarda (por defecto, 1 s).
- **Sesión y guardas:** `gestion/route.tsx` en `beforeLoad` hace `ensureQueryData(sessionQuery)`; si es un `401`, `throw redirect({ to: '/login', search: { redirect: location.href } })`; si no, devuelve `{ user }` al contexto. Las rutas por rol (`usuarios`, `cuenta`) miran `context.user.role` con `can()` en su `beforeLoad` y, si no, redirigen a `/gestion/libros`. Los componentes no leen el usuario del contexto (es una foto del momento de navegar): usan `useSession()`, que lee la consulta y ve, p. ej., un cambio de nombre.
- **Login:** al entrar con éxito, `setQueryData(['session'], { user })` y navegar a `redirect` o a `/gestion/libros`. `redirect` solo se acepta si empieza por `/` y no por `//` (si no, se ignora): evita una _redirección abierta_ a otro sitio.
- **Logout:** `POST /auth/logout`, `queryClient.clear()` y a `/login`. Lo mismo hace el `401` global (sin el `POST`), ver `datos.md`.
- **404:** si el loader de una ficha recibe `ApiError` `404`, `throw notFound()` y la ruta pinta su `notFoundComponent`; una URL que no existe cae en el de `__root`. Los demás errores van al `errorComponent` de la ruta (ver `datos.md`).

### `apps/web/docs/datos.md` — consultas, mutaciones y errores

- **Cliente:** una instancia, `lib/api.ts`: `createApiClient({ baseUrl: '/api' })` (cookie). Funciones por recurso con nombres fijos: `api.<recurso>.list(query)`, `.get(id)`, `.create(body)`, `.update(id, body)`, `.delete(id)`, y las acciones por su nombre (`api.loans.return(id, body)`). Las define la tarea 3 (`auth`) y cada tarea añade las de su recurso. Las respuestas ya vienen tipadas desde `@jarvis/schemas`.
- **Consultas:** `features/<tema>/queries.ts` exporta una factoría con `queryOptions`:
  ```ts
  export const bookQueries = {
    all: ['books'] as const,
    list: (query: BookListQuery) =>
      queryOptions({ queryKey: ['books', 'list', query], queryFn: () => api.books.list(query) }),
    detail: (id: string) =>
      queryOptions({ queryKey: ['books', 'detail', id], queryFn: () => api.books.get(id) }),
  };
  ```
  El primer elemento de la clave es el recurso en inglés y plural, como en la API (`books`, `authors`, `genres`, `sagas`, `loans`, `readings`, `users`, `session`). La clave lleva la query **de la API** (tras convertir `page`), así dos pantallas con los mismos filtros comparten caché. Las mismas opciones sirven al loader, a `useSuspenseQuery` y a `useQuery`.
- **Valores por defecto** (`lib/query-client.ts`): `staleTime` de 30 s (evita pedir dos veces lo que el loader o el preload acaban de traer); `refetchOnWindowFocus` activado (al volver a la pestaña se refresca y una sesión cerrada desde fuera se nota); `retry` solo para `503` y fallos de red, como mucho 2 veces; mutaciones sin reintento.
- **Consultas secundarias** (combobox, búsquedas dentro de un diálogo): `useQuery` con `placeholderData: keepPreviousData` para que la lista no parpadee al escribir.
- **Mutaciones:** un hook por operación en `queries.ts` (`useCreateBook`, `useReturnLoan`…). En `onSuccess`, `return Promise.all([...invalidateQueries])`: la mutación sigue «pendiente» hasta tener los datos nuevos, así el botón no se libera antes de que la pantalla cambie. Qué invalida cada una:

  | Mutación de…                                       | Invalida                                              |
  | -------------------------------------------------- | ----------------------------------------------------- |
  | libros                                             | `books`                                               |
  | autores, géneros, sagas (crear, renombrar, borrar) | su recurso y `books` (el listado muestra sus nombres) |
  | préstamos                                          | `loans` y `books` (estado «prestado»)                 |
  | lecturas                                           | `readings`                                            |
  | usuarios                                           | `users` y `readings` (nombres)                        |
  | mi cuenta (nombre)                                 | `session` y `readings`                                |

  Si una pantalla nueva muestra datos de otro recurso, se añade a esta tabla.

- **Borrar lo que se está viendo:** navegar fuera primero, luego `removeQueries` del detalle e invalidar la lista (si no, la ficha se volvería a pedir y daría `404`).
- **Errores — una sola vía.** El api-client lanza `ApiError` (`statusCode`, `message`); un fallo de red llega como el `TypeError` de `fetch` y se trata como `503`. `lib/errors.ts` tiene `isApiError(error, status?)` y `errorMessage(error)`: el `message` de la API para `400`/`404`/`409`; «No tienes permiso para esto» (`403`); «Jarvis no responde, prueba en un momento» (`503` y red); «Algo ha fallado» (`500` y lo demás).
  | Código        | Consulta                                   | Mutación                                                                                |
  | ------------- | ------------------------------------------ | --------------------------------------------------------------------------------------- |
  | `401`         | al login                                   | al login                                                                                |
  | `400` / `409` | —                                          | desde un formulario: en el formulario; desde un botón o diálogo: aviso con el `message` |
  | `403`         | `errorComponent`                           | aviso                                                                                   |
  | `404`         | `notFound()` en el loader                  | aviso con el `message`                                                                  |
  | `500`         | `errorComponent`                           | aviso                                                                                   |
  | `503` / red   | reintenta 2 veces y luego `errorComponent` | aviso                                                                                   |
- **Dónde se hace:** `createQueryClient({ onUnauthorized })` pone `onError` en `QueryCache` y `MutationCache`. Ante un `401` llama a `onUnauthorized` (en `main.tsx`: `queryClient.clear()` y `router.navigate` a `/login?redirect=…`), salvo si la consulta o mutación lleva `meta: { handles401: true }` (el login, y `sessionQuery`, cuyo `401` resuelve el `beforeLoad`). En mutaciones, cualquier otro error se muestra con `toast.error(errorMessage(error))`, salvo con `meta: { handlesErrors: true }` (los formularios, ver `formularios.md`). El `meta` se tipa una vez (`Register` de TanStack Query).
- **`errorComponent` compartido** (`components/route-error.tsx`): `errorMessage` y un botón «reintentar» que hace `router.invalidate()` (y resetea la consulta fallida con `useQueryErrorResetBoundary`).

### `apps/web/docs/formularios.md`

- **react-hook-form + `zodResolver`** para todo lo que se envía a la API, también un solo campo (renombrar en la fila, prestar): un único patrón.
- **Esquema de formulario derivado, no escrito a mano:** de los de `@jarvis/schemas` con `.pick`/`.extend`, en `features/<tema>/<x>-form.ts` junto con la conversión a la petición. Los campos de texto del formulario son `string`; el esquema convierte `""` → `null` (o lo omite al crear) y texto → número. `useForm<z.input<typeof S>, unknown, z.output<typeof S>>`: el formulario trabaja con la entrada y `onSubmit` recibe la salida ya convertida.
- **Mensajes en español:** `lib/zod.ts` hace `z.config(z.locales.es())` y se importa el primero en `main.tsx`; los mensajes propios de `@jarvis/schemas` (p. ej. `readingDateMessages`) se respetan.
- **Edición:** valores iniciales desde la consulta (`defaultValues`); el `PATCH` lleva solo los campos cambiados (`formState.dirtyFields`); un campo vaciado se manda como `null` (contrato de `PATCH`).
- **Errores de la API:** la mutación lleva `meta: { handlesErrors: true }`; el envío usa `mutateAsync` y, al fallar, `400`/`409` → `setError('root.server', { message })`, que se pinta encima del botón de enviar; el resto, `toast.error(errorMessage(error))`; el `401` lo sigue llevando la vía global. No se intenta asignar el mensaje a un campo concreto (la API no dice cuál).
- **Envío:** el botón se deshabilita mientras `isSubmitting`; al terminar bien, aviso y navegación o cierre del diálogo.
- **Lógica pura con test:** las conversiones de `<x>-form.ts` (p. ej. `"" → null`, saga vacía quita el orden) son buen candidato a test unitario.

### `docs/web.md` — para el usuario

Como `docs/backend.md`: de un tirón, el porqué en lenguaje claro, comparando con lo que ya conoce de React + Vite cuando ayude.

1. **Las piezas:** diagrama navegador → web (Vite en `:5173`) → proxy `/api` → api (`:3000`), y `packages/schemas` + `packages/api-client` compartidos (web ahora, asistente en la fase 3). Una línea por librería (TanStack Router, Query, react-hook-form, Tailwind + shadcn, Sonner, MSW) y para qué está.
2. **Arranque:** `main.tsx` → Zod en español, `queryClient`, `router` con el `queryClient` en el contexto, providers.
3. **Viaje de una navegación:** pasar el ratón por un libro → preload → `loader` → `ensureQueryData` → api-client → proxy → API → caché → la ruta pinta con `useSuspenseQuery`. Frente a «`useEffect` + `fetch` al montar».
4. **Viaje de un clic:** un adulto presta un libro: formulario (react-hook-form valida con el esquema derivado) → `useCreateLoan` → `fetch` con la cookie (mismo origen) → proxy quita `/api` → API → `201` → invalidar `loans` y `books` → la ficha y el listado se refrescan → aviso. Variantes: `409` (ya prestado) en el formulario; `401` (sesión cerrada en otra pestaña) → login y vuelta a donde estaba.
5. **Cada estado en su sitio:** la tabla y por qué no hay Redux/Zustand (dos fuentes de verdad, invalidación manual), y cuándo tendría sentido.
6. **Por qué está organizado así:** mismo origen con proxy (sin CORS, cookie `SameSite=Lax`); api-client a mano y no generado desde OpenAPI; tipos y validación desde `@jarvis/schemas`; features como los módulos de la API; rutas finas; filtros en la URL; invalidar por recurso; errores por una sola vía; permisos en la interfaz solo cosméticos; MSW en tests.
7. **Conceptos:** sección vacía con una línea: se completa al cerrar la fase con los conceptos de cada tarea (como en `backend.md`).

### `CLAUDE.md` raíz

En «Estructura», cambiar «Hoy solo existen…» para reflejar que existen `apps/api` y `packages/schemas`, que `apps/web` tiene ya su `CLAUDE.md` y guías (código desde la tarea 4) y que `packages/api-client` llega en la tarea 3. Añadir `docs/web.md` junto a la mención de `docs/backend.md` («cómo está hecha la web y por qué»).

## Archivos

- `apps/web/CLAUDE.md` — crear: convenciones, estructura, tabla de guías, estados, nombres, tests.
- `apps/web/docs/rutas.md` — crear: árbol de rutas, search params, loaders, sesión y guardas, login/logout, 404.
- `apps/web/docs/datos.md` — crear: api-client, `queryOptions` y claves, valores por defecto, mutaciones e invalidación, errores.
- `apps/web/docs/formularios.md` — crear: react-hook-form, esquemas derivados, edición, errores de la API.
- `docs/web.md` — crear: piezas, arranque, viajes, estados, porqués, conceptos (vacío).
- `CLAUDE.md` — modificar: «Estructura» y mención de `docs/web.md`.

Guías de la API que aplican: ninguna (no se toca `apps/api`). Contexto que sí hay que leer: `docs/fases/fase-2-plan.md` (decisiones), `docs/api-contrato.md`, `docs/dominio.md` (permisos), `docs/backend.md` y `apps/api/CLAUDE.md` + una guía (`apps/api/docs/rutas.md`) como modelo de estilo.

## Subtareas

- [x] **1.1 — Convenciones para programar:** `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `datos.md`, `formularios.md` y el `CLAUDE.md` raíz. Tests: ninguno (documentación).
- [x] **1.2 — `docs/web.md`:** la explicación para el usuario, coherente con 1.1 (mismos nombres de archivos, claves y flujos). Tests: ninguno.

## Tests

Sin tests (documentación). Comprobaciones de revisión:

- [x] Cada tarea 3–16 del plan encuentra en los documentos lo que necesita: 3 (nombres de funciones del cliente, `ApiError`), 4 (estructura, `routeTree.gen.ts`, proxy y `API_PROXY_TARGET`, lint, MSW), 5 (`lib/zod.ts`, `components/ui` y `layout`), 6 (sesión, guarda, `redirect`, `401` global, logout), 7 (`can()`, ocultar), 8–9 (search params, `page`, loaders, invalidación del catálogo), 10 (404, borrar lo que se ve), 11 (`useQuery` + `keepPreviousData`), 12 (esquema derivado, `PATCH` con lo cambiado, errores en el formulario), 13–14 (invalidación de préstamos y lecturas, `scope`), 15–16 (guardas por rol, invalidaciones de usuarios y cuenta).
- [x] Nada contradice el plan de la fase ni `docs/api-contrato.md` (p. ej. `401` en `PUT /auth/password` no aplica: es `400`).
- [x] Mismos nombres en `docs/web.md` y en las guías.
- [x] `pnpm format:check` pasa (Prettier también formatea Markdown).

## Conceptos nuevos

- **Estado del servidor frente a estado del cliente:** lo que es una copia de datos de la API (cacheada, puede quedarse vieja, se invalida) frente a lo que solo existe en el navegador. Mezclarlos en un store crea dos fuentes de verdad.
- **Loader y preload:** pedir los datos de una ruta al navegar (o al pasar el ratón por el enlace), antes de pintar, en vez de en un `useEffect` al montar, que encadena peticiones.
- **Claves de consulta e invalidación:** la caché se indexa por clave; invalidar por prefijo marca como viejas todas las consultas de un recurso y vuelve a pedir las que están en pantalla.
- **Suspense:** el componente «espera» a tener datos y la carga/error los resuelve un límite superior (la ruta), en vez de `if (isPending)` en cada componente.
- **La URL como estado:** filtros y página en search params validados: se comparten, sobreviven a recargar y funcionan con atrás/adelante.
- **Redirección abierta:** aceptar cualquier `redirect` permitiría enlaces de casa que acaban en otro sitio; solo rutas internas.
- **Mismo origen con proxy:** el navegador solo ve un origen; sin CORS y con la cookie funcionando igual en desarrollo y producción.
- **Standard Schema:** interfaz común de librerías de validación (Zod 4 la implementa) que permite pasar el esquema al router sin adaptador.

## Fuera de alcance

- `apps/web/docs/diseno.md` (tokens, componentes, patrones de interfaz) — tarea 2.
- Cualquier código, `package.json`, Dockerfile o Compose de la web — tareas 3 y 4.
- `packages/api-client/CLAUDE.md` y sus pruebas — tarea 3 (aquí solo lo que la web necesita saber del cliente).
- Atajos de teclado — tarea 17.

## Registro de implementación

### 1.1 — Convenciones para programar

- **Archivos:** creados `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/docs/datos.md`, `apps/web/docs/formularios.md`; modificado `CLAUDE.md` raíz («Estructura»: qué existe hoy y mención de `docs/web.md`).
- **Añadidos que no estaban literalmente en la especificación** (concreciones, no cambios de criterio):
  - `apps/web/CLAUDE.md`: la tarea en que aparece cada pieza también por feature (`session` 6, `catalog` 8, `books` 9–12, `loans` 13, `readings` 14, `account` 15, `users` 16); `library:write` aclarado como «libros, catálogo y préstamos»; la factoría de la sesión se llama `sessionQuery` (no `sessionQueries`, porque es una sola consulta).
  - `rutas.md`: esquema de search params de libros de ejemplo (`loaned: z.boolean()`: el router parsea la URL como JSON); `stripSearchParams` vía `search.middlewares`; ejemplo de ruta con `loaderDeps` → `toBookListQuery`; ejemplo del loader de ficha con `.catch` → `notFound()`; `beforeLoad` de `/gestion` relanza los errores que no son `401`.
  - `datos.md`: ejemplo de `useCreateLoan` (`api.loans.create(bookId, body)`, porque el endpoint es `POST /books/:id/loans`; la tarea 3/13 puede renombrarlo); declaración del `Register` de `meta`; las consultas no muestran aviso en errores (van al `errorComponent`).
  - `formularios.md`: ejemplo de `onSubmit` con `mutateAsync`; en el `catch` el `401` no muestra aviso (ya lo lleva la vía global; si no, saldría un aviso además del salto al login).
- **Para la revisión:** `pnpm format:check` pasa, pero `.prettierignore` excluye `*.md` («docs escritos a mano»), así que no comprueba estos archivos; las tablas se alinearon a mano. `BookListQuery` de `@jarvis/schemas` es el tipo de **salida** (`limit`/`offset` obligatorios, `loaned` booleano): encaja con `toBookListQuery`, pero la tarea 3 decide si el cliente acepta ese tipo o el de entrada. Tests de la API no ejecutados (Docker parado); no hay cambios de código.

### 1.2 — `docs/web.md`

- **Archivos:** creado `docs/web.md` (piezas, arranque, viaje de una navegación, viaje de un clic con variantes `409`/`401`/`503`, cada estado en su sitio, por qué está organizada así, conceptos vacío).
- **Añadidos que no estaban literalmente en la especificación:** el viaje de una navegación usa la ficha de un libro (preload → loader → `useSuspenseQuery`, y el `404` → `notFound()`) y cierra con un párrafo sobre listados (`toBookListQuery`, `page` en la clave); la variante `503` del clic explica por qué las mutaciones no se reintentan; Caddy en la fase 4 como proxy de producción (del plan de la fase).
- **Para la revisión:** el mensaje del `409` del ejemplo («El libro ya está prestado») es el real de `apps/api/src/modules/loans/routes.ts`. El esquema del formulario de préstamo se nombra solo como «en `features/loans/`» (la tarea 13 le pondrá nombre). `pnpm format:check` pasa, pero no mira `*.md` (`.prettierignore`).

### Mejoras de la revisión (R1, R2, R3, R5)

- **Archivos:** `apps/web/docs/datos.md` (R1: tabla de invalidación; R2: «Dónde se hace»), `apps/web/docs/rutas.md` (R2: «Sesión y guardas»; R3: «Login y logout»; R5: «Loader»), `apps/web/CLAUDE.md` (R5: `src/router.tsx`).
- **Añadidos que no estaban literalmente en la revisión:** R2 lleva un ejemplo del `onError` del `QueryCache` (`isApiError(error, 401)` + `query.meta?.handles401 && query.state.data === undefined`) y separa los dos usos de `handles401` (login: siempre; `sessionQuery`: solo sin datos). R5 añade en `rutas.md` («Loader») el porqué de `defaultPreloadStaleTime: 0`, junto a `defaultPreload: 'intent'`; si no, la opción quedaba sin explicar.
- **Para la revisión:** `docs/web.md` no cambia: remite a la tabla de `datos.md` y no describe ni la excepción de `handles401` ni la regla de `redirect`. `datos.md` reformateado con `prettier --ignore-path /dev/null` (como en R6) por la tabla.

### Mejora de la revisión (R8)

- **Archivos:** `apps/web/docs/datos.md` («Dónde se hace», `401`).
- **Añadido que no estaba literalmente en la revisión:** cómo saber la ruta actual (`router.state.location.pathname`), para que la tarea 6 no tenga que buscarlo.
- **Para la revisión:** `docs/web.md` no cambia (describe un único `401` de una mutación, donde no hay carrera). `datos.md` reformateado con `prettier --ignore-path /dev/null`.

## Revisión

Resultado: necesita cambios (ninguno bloqueante: huecos de criterio que conviene cerrar antes de que las tareas 6–16 los copien).

Comprobaciones: las tareas 3–16 encuentran lo que necesitan; nada contradice el plan ni `docs/api-contrato.md`; mismos nombres en `docs/web.md` y en las guías (`BookListQuery`, `CreateLoanRequest`, `BookDetail`, `readingDateMessages` existen en `@jarvis/schemas`). `pnpm format:check`, `pnpm -r typecheck` y `pnpm -r lint` pasan; tests no ejecutados (sin cambios de código).

- [x] (aceptada) **R1 · recomendable · `apps/web/docs/datos.md` (tabla de invalidación)** — faltan recursos: libros no invalida `readings` (lecturas muestra el título y borrar un libro borra sus lecturas); usuarios no invalida `session` (el admin editándose a sí mismo); mi cuenta no invalida `users` (el listado del admin muestra su nombre) → libros: `books` y `readings`; usuarios: `users`, `readings` y `session`; mi cuenta: `session`, `readings` y `users`. La guía promete que «nunca queda una pantalla desfasada» y con `ensureQueryData` la lista vieja se pinta tal cual al entrar.
- [x] (aceptada) **R2 · recomendable · `apps/web/docs/datos.md` («Dónde se hace») y `rutas.md` («Sesión y guardas»)** — `sessionQuery` con `handles401` se salta la vía global en **todos** sus `401`, también al refrescarse al volver a la pestaña; como ya tiene datos, `useSuspenseQuery` no lanza el error y no pasa nada. En una pantalla cuya única consulta es la sesión (`/gestion/cuenta`) una sesión cerrada desde fuera no se nota → la excepción vale solo si la consulta aún no tiene datos (`query.state.data === undefined`: la primera carga, que resuelve el `beforeLoad`); un `401` al refrescar una sesión ya cargada va al login. Es un criterio de «terminada cuando» del plan.
- [x] (aceptada) **R3 · recomendable · `apps/web/docs/rutas.md:86`** — «empieza por `/` y no por `//`» deja pasar `/\otro-sitio.com`: los navegadores leen `\` como `/` y eso es `//otro-sitio.com` → aceptar `redirect` solo si `new URL(redirect, location.origin).origin === location.origin`. Con `navigate` del router no llegaría a salir (`pushState` a otro origen falla), pero la regla queda escrita como la defensa y es incompleta.
- [x] (aceptada) **R4 · opcional · trivial · `docs/web.md` («Viaje de una navegación», paso 2)** — «si la caché ya tiene ese libro y es reciente (menos de 30 s), no pide nada; si no, llama a la `queryFn`» no es lo que hace `ensureQueryData`: devuelve lo que haya en caché aunque esté viejo, y es `useSuspenseQuery` quien lo refresca en segundo plano al pintar → «si la caché ya tiene ese libro lo usa sin esperar (si tiene más de 30 s, se refresca en segundo plano al pintar); si no, llama a la `queryFn`». Es la explicación para aprender: mejor que sea exacta.
- [x] (aceptada) **R5 · opcional · `apps/web/CLAUDE.md` (`src/router.tsx`)** — añadir `defaultPreloadStaleTime: 0` a `createRouter`, como recomienda TanStack Router cuando la caché es TanStack Query: cada preload pasa por el loader y decide el `staleTime` de Query (una sola caché), en vez de que el router guarde además 30 s su propio resultado.
- [x] (aceptada) **R6 · opcional · trivial · `apps/web/CLAUDE.md`, `apps/web/docs/datos.md`, `apps/web/docs/rutas.md`** — Prettier no los mira (`.prettierignore` excluye `*.md`) y tres tablas quedaron desalineadas a mano (y `*…*` en vez de `_…_`) → pasar `prettier --write --ignore-path /dev/null` a esos tres archivos. El `CLAUDE.md` raíz ya fallaba antes de esta tarea; no se toca.
- [x] (aceptada) **R7 · opcional · trivial · `apps/web/docs/rutas.md` («Login y logout»)** — `setQueryData(['session'], { user })` → `setQueryData(sessionQuery.queryKey, { user })`: la clave de `queryOptions` lleva el tipo de los datos y TypeScript comprueba lo que se guarda.

Segunda vuelta: R1, R2, R3 y R5 aplicadas y coherentes entre `datos.md`, `rutas.md`, `apps/web/CLAUDE.md` y `docs/web.md` (el `state.data` sigue `undefined` tras un error en la primera carga, así que la excepción de `sessionQuery` hace lo que dice). `pnpm format:check`, `prettier --check --ignore-path /dev/null` de los `.md` de la tarea, `pnpm -r typecheck` y `pnpm -r lint` pasan; tests no ejecutados (Docker parado, sin cambios de código).

- [x] (aceptada) **R8 · recomendable · `apps/web/docs/datos.md` («Dónde se hace», `401`)** — con la sesión caducada, al volver a la pestaña se refrescan a la vez todas las consultas activas y cada `401` llama a `onUnauthorized`: varios `clear()` y `navigate` seguidos, y si una llamada lee la ruta actual cuando ya es `/login`, el `redirect` queda anidado (`/login?redirect=/login?redirect=…`) → `onUnauthorized` no hace nada si la ruta actual ya es `/login`. Una línea en la guía evita que la tarea 6 lo descubra a base de fallos.

Tercera vuelta: R8 aplicada en `datos.md` («Dónde se hace») y coherente con `docs/web.md` y `rutas.md` («Logout»); varios `401` en el mismo instante leen todos la ruta original, así que solo se repiten `clear()` y `navigate` sin anidar el `redirect`. `pnpm format:check`, `prettier --check --ignore-path /dev/null` de los `.md` de la tarea, `pnpm -r typecheck` y `pnpm -r lint` pasan. Resultado: lista para terminar.

## Cierre

- **Documentado:** la arquitectura de la web en `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `datos.md` y `formularios.md` (para programar) y en `docs/web.md` (para el usuario); «Estructura» del `CLAUDE.md` raíz al día. Tres notas en «Notas» de `docs/fases/fase-2-plan.md`: seguir los nombres de las guías, pendientes de la tarea 3 (tipo de `BookListQuery` en el cliente, nombre de `api.loans.create`) y cómo formatear los `.md`.
- **Deuda:** Prettier no comprueba los Markdown (`docs/deuda.md`, «Mejoras posibles»).
- **Pendiente para otras tareas:** `apps/web/docs/diseno.md` (tarea 2); `docs/web.md` deja «Conceptos» vacía hasta el cierre de la fase; las tareas 3–16 actualizan las guías si cambian algo de lo fijado aquí.
