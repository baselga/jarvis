# apps/web — convenciones

Web de gestión de la casa (React + Vite + TanStack Router y Query + Tailwind v4 + shadcn/ui). Conoce la API por `docs/api-contrato.md` y `docs/dominio.md` del raíz, nunca leyendo `apps/api`. Tipos desde `@jarvis/schemas`; peticiones solo con `@jarvis/api-client`.

Este archivo tiene lo que vale para cualquier cambio. Los patrones de cada tema están en `docs/`: lee solo las guías de lo que vayas a tocar. Cómo está hecha la web y por qué, para personas: `docs/web.md` del raíz (no hace falta leerlo para programar).

| Si vas a tocar…                                                             | Lee                   |
| --------------------------------------------------------------------------- | --------------------- |
| Rutas, search params, loaders, sesión, guardas, login/logout, 404           | `docs/rutas.md`       |
| Consultas, mutaciones, claves e invalidación, errores de la API             | `docs/datos.md`       |
| Formularios: esquemas, valores iniciales, envío, errores en el formulario   | `docs/formularios.md` |
| Aspecto, componentes, patrones de interfaz (diálogos, avisos, vacío, móvil) | `docs/diseno.md`      |

Una pantalla nueva suele necesitar `rutas.md` y `datos.md` (y `formularios.md` si edita algo).

## Estructura

El código llega desde la tarea 4 de la fase 2; entre paréntesis, la tarea en que aparece cada pieza.

```
src/main.tsx          Arranque: importa lib/zod.ts (lo primero), crea queryClient (con onUnauthorized: () => redirectToLogin(router))
                      y router y monta los providers. (4; 5 y 6 lo completan)
src/router.tsx        createAppRouter(queryClient, history?): createRouter({ routeTree, context: { queryClient }, defaultPreload: 'intent',
                      defaultPreloadStaleTime: 0, defaultErrorComponent: RouteError }) y el `Register` del router. Factoría: los tests
                      crean el suyo. redirectToLogin(router): el `401` global (vaciar caché e ir al login), compartido por
                      main.tsx y renderRoute(). (4; errores en 6)
src/routeTree.gen.ts  Generado por el plugin de Vite. Versionado; fuera de Prettier y ESLint. No se edita. (4)
src/routes/           Rutas por ficheros (segmentos en español). Finas: params, validateSearch, beforeLoad,
                      loader y la página, que compone componentes de features/. Árbol en docs/rutas.md. (4 y siguientes)
                      __root.tsx: layout raíz, 404 y <Toaster> (aquí y no en main.tsx: los tests, que montan el router, ven los avisos). (4; Toaster en 5)
                      estado.tsx: diagnóstico público (`/health` de la API por el proxy). (4)
                      muestrario.tsx: catálogo de componentes, solo en desarrollo. (5)
                      gestion/: lecturas, usuarios y cuenta, provisionales con su staticData.mode y sus guardas por rol (7);
                      catalogo/: layout con Sidebar y contadores, una ruta fina por tipo (autores, generos, sagas). (8)
                      libros/: listado (9); nuevo, $bookId/index y $bookId/editar, provisionales desde la 9 (contenido en 10 y 12).
src/features/<tema>/  health (4), showcase (muestrario, 5), session (6), catalog (8), books (9–12), loans (13), readings (14), account (15), users (16).
                      session: queries.ts (sessionQuery, useSession, useLogin, useLogout), login-destination.ts (destino tras el login,
                      mismo origen y nunca /login), login-form.ts, components/ (LoginPage, LoginForm). (6)
                      queries.ts (queryOptions + hooks de mutación), components/, <x>-form.ts (esquema de
                      formulario y conversión a la petición), search.ts (esquema de search params si se comparte).
                      catalog: catalog-config.ts (CatalogKind y textos, ruta y filtro de libros por tipo), queries.ts (genérico
                      por tipo, ver docs/datos.md), search.ts, catalog-name-form.ts, components/ (CatalogPage, CatalogTable,
                      CatalogRenameRow, CatalogCreateForm). (8)
                      books: search.ts (bookSearchSchema, 8; toBookListQuery, BOOKS_PAGE_SIZE y helpers de filtros, 9), queries.ts
                      (bookQueries, bookFilterOptionsQuery; 9), book-filters.ts (catalogFilters, catalogOptionName,
                      useSetBookFilters: lo que comparten lateral y chips; 9), components/ (BooksPage, BookTable, BookFilters, BookActiveFilters; 9).
src/components/ui/    shadcn (generado y retocado; kebab-case como lo genera shadcn) y native-select.tsx. (5; toggle y toggle-group, 9)
src/components/layout/ Maquetación propia: AuthLayout (6), StatusBar (6 solo el modo; 7 la completa), AppShell, TopNav, Sidebar (7),
                      Panel, PageHeader (5). AppShell, TopNav y StatusBar son presentacionales: usuario, logout y modo
                      llegan por props desde el layout de routes/gestion/route.tsx (no dependen de features/session).
src/components/       Otros compartidos propios: lavi-sprite (5), route-error (6), search-box, pagination,
                      empty-state, confirm-dialog (8), filter-chip (9), tag, back-link, rating,
                      description-list (10), combobox (11). Inventario en docs/diseno.md.
src/lib/              api.ts (instancia del cliente, 4), query-client.ts (createQueryClient({ onUnauthorized, retry? }), 4; errores
                      y `Register` del meta en 6), errors.ts (isApiError, errorMessage; 6),
                      permissions.ts (Action, can, roleLabels; 7), zod.ts (5), utils.ts (cn, 5),
                      pagination.ts (PAGE_SIZE, toPageQuery, pageItems; 8).
src/test/             setup.ts, server.ts (MSW), render.tsx (helpers), fixtures.ts (usuarios por rol). (4; fixtures en 6)
src/index.css         Tailwind y tema (@theme), según docs/diseno.md. (4; tema en 5)
components.json       Configuración de shadcn (estilo, rutas de `shadcn add`, alias). (5)
docs/                 Guías por tema (ver la tabla de arriba).
```

## Cada estado en su sitio

| Estado                                            | Dónde vive                                 |
| ------------------------------------------------- | ------------------------------------------ |
| Datos del servidor                                | TanStack Query                             |
| Sesión (quién soy)                                | La consulta `['session']` (`useSession()`) |
| Filtros, página, pestaña, recurso abierto         | URL (search params / params)               |
| Formularios                                       | react-hook-form                            |
| Interfaz local (diálogo abierto, fila en edición) | `useState`                                 |
| Avisos                                            | Sonner (`toast`)                           |

- No copies datos de una consulta a `useState`, salvo como valores iniciales de un formulario: serían dos fuentes de verdad y la copia se queda vieja al invalidar.
- Sin librería de estado global (Zustand, Redux). Se añade solo si aparece estado del cliente compartido entre partes lejanas que no encaje en la tabla (candidatos: chat en la fase 3, voz en la 6).

## Reglas que valen siempre

- **Alias `@/` → `src/`** para importar entre carpetas de primer nivel de `src/` (`@/components/ui/button`, `@/lib/api`, `@/features/health/queries`); dentro de una misma feature o carpeta, relativos (`./queries`, `../queries`). Lo definen los `paths` de `tsconfig.app.json`, que Vite lee con `resolve.tsconfigPaths`; el `tsconfig.json` de solución los repite solo para shadcn, que los busca ahí.
- **Imports directos al archivo**, sin `index.ts` que reexporten. Una feature puede importar el `queries.ts` de otra; lo que comparten varias features va a `components/`.
- **Enlaces y navegación tipados:** `<Link to="/gestion/libros/$bookId" params={{ bookId }}>` y `navigate({ to, params, search })`, nunca URLs armadas a mano.
- **Permisos en la interfaz:** `can(role, action)` de `lib/permissions.ts` (tarea 7), espejo de la tabla de `docs/dominio.md`. Lo que el rol no puede hacer se **oculta**, no se deshabilita. Es cosmético: quien decide es la API (`403`). Acciones: `library:write` (libros, catálogo y préstamos), `readings:write-own`, `account:edit` (nombre y contraseña propios), `users:manage`. Se pregunta por permisos, nunca por roles (p. ej. «solo lectura» es `!can(role, 'library:write')`, no `role === 'guest'`).
- **Navegadores modernos** (regla del `CLAUDE.md` raíz, salvo `appearance: base-select`, ver `docs/diseno.md`). **Solo tema oscuro.**

## Nombres

- Archivos en kebab-case, también los componentes (`book-table.tsx` exporta `BookTable`).
- Segmentos de URL en español (`/gestion/libros/nuevo`); identificadores en inglés; textos de la interfaz y comentarios en español.
- Factorías de consultas `<recurso>Queries` (`bookQueries.list(…)`, `bookQueries.detail(id)`); la de la sesión es `sessionQuery`.
- Hooks de mutación `use<Verbo><Recurso>` (`useCreateBook`, `useReturnLoan`).
- Esquemas de formulario `<X>FormSchema` en `features/<tema>/<x>-form.ts` (`BookFormSchema` en `book-form.ts`).

## Tests

- Vitest + Testing Library + MSW, archivo junto al código (`foo.tsx` → `foo.test.tsx`).
- MSW intercepta `fetch` en la red: el test usa el api-client, Query y el router reales; solo cambia la respuesta. `onUnhandledFrame: 'error'` (una petición sin handler rompe el test; en msw 3 ya no se llama `onUnhandledRequest`) y handlers por defecto en `src/test/server.ts`; cada test sobrescribe los suyos con `server.use(…)`.
- `QueryClient` nuevo por test, de `createQueryClient` con `retry: false` y el mismo `redirectToLogin` que la app: `renderRoute(path)` de `src/test/render.tsx` monta la app entera en esa URL (historial en memoria) y devuelve lo de `render` y el `router` (el `queryClient`, en `router.options.context.queryClient`). Usuarios por rol en `src/test/fixtures.ts`; `GET /api/auth/me` responde por defecto con el adulto, y los listados de autores, géneros y sagas, vacíos (los pide cualquier ruta del catálogo).
- **Los tests de rutas van en la feature** (`features/session/session-routes.test.tsx`) o junto a un componente de layout (`components/layout/app-shell.test.tsx`), nunca en `src/routes/`: el plugin del router trataría el archivo de test como una ruta.
- Buscar por rol y texto accesible (`getByRole`, `getByLabelText`), sin snapshots.
- Qué se prueba: lo que fija el plan de la fase (sesión y `401` en la tarea 6, permisos en la 7) y lógica pura que lo merezca (p. ej. las conversiones de `<x>-form.ts`).
- Ejecutar: `pnpm --filter @jarvis/web test`.

## Desarrollo

- Servicio `web` en Compose: servidor de Vite en `http://localhost:5173`.
- **`/muestrario`** (solo en desarrollo; en producción, 404): cada componente con sus variantes, para revisarlo a ojo. Quien añade un componente añade su sección en `features/showcase/components/showcase-page.tsx`.
- **Proxy:** Vite reenvía `/api/*` a `API_PROXY_TARGET` quitando el prefijo (`http://api:3000` en Docker, `http://localhost:3000` desde el host). El navegador solo ve un origen: sin CORS y con la cookie funcionando como en producción.
- **Lint:** bloque `apps/web/**` del `eslint.config.js` raíz: `eslint-plugin-react-hooks`, `@tanstack/eslint-plugin-query` (avisa, p. ej., de variables que usa `queryFn` y faltan en la clave) y `@tanstack/eslint-plugin-router` (orden de propiedades de `createFileRoute`). `only-throw-error` deja lanzar `redirect()` y `notFound()` del router.
- **TypeScript:** `tsconfig.json` de solución con `tsconfig.app.json` (`src/`, tipos del navegador) y `tsconfig.node.json` (`vite.config.ts`, tipos de Node); `typecheck` es `tsc -b`. Una función exportada cuyo tipo inferido arrastre tipos internos de una librería necesita el tipo de retorno escrito (TS2883).
- **Tests:** la configuración de Vitest está en `vite.config.ts` (jsdom, `src/test/setup.ts` y `NODE_ENV=test`, para que los devtools no se monten en los tests dentro del contenedor). Las URL relativas (`/api/health`) funcionan en los tests sin más: MSW las resuelve contra el `location` de jsdom.
- **Devtools** de Query y del router en `__root.tsx`: solo se pintan con `NODE_ENV=development`.
