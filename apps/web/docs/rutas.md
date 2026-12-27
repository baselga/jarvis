# Rutas: router, URL y sesión

Léela si añades o cambias una ruta, sus search params o su loader, o tocas la sesión, las guardas por rol, el login/logout o las páginas de 404. Cómo se piden los datos y se tratan los errores está en `datos.md`.

## Árbol de rutas

Rutas por ficheros en `src/routes/` (TanStack Router). Segmentos en español; `route.tsx` es el layout de su carpeta (pinta un `<Outlet>`).

```
__root.tsx                        createRootRouteWithContext<{ queryClient: QueryClient }>(); notFoundComponent global
index.tsx                         → redirect a /gestion/libros (hasta la fase 3); hasta la tarea 6, a /estado
estado.tsx                        diagnóstico, público: el /health de la API por el proxy
muestrario.tsx                    catálogo de componentes; beforeLoad: notFound() fuera de desarrollo
login.tsx                         search { redirect? }; con sesión → redirect al destino
gestion/route.tsx                 beforeLoad: sesión (ver abajo); AppShell + <main> con <Outlet>
gestion/index.tsx                 → redirect a /gestion/libros
gestion/libros/route.tsx          staticData { mode: 'libros' }; sin component (pinta <Outlet>)
gestion/libros/index.tsx          listado (search: q, authorId, genreId, sagaId, loaned, page; bookSearchSchema
                                  de features/books/search.ts, desde la tarea 8 para enlazar desde el catálogo)
gestion/libros/nuevo.tsx          alta (provisional desde la tarea 9; su contenido, en la 12)
gestion/libros/$bookId/index.tsx  ficha (provisional desde la 9; su contenido, en la 10)
gestion/libros/$bookId/editar.tsx edición (provisional desde la 9; su contenido, en la 12)
gestion/catalogo/route.tsx        staticData { mode: 'catálogo' }; layout: Sidebar con los 3 tipos y su
                                  contador (loader: 3 consultas `limit: 1`, solo por `total`) + <Outlet>
gestion/catalogo/index.tsx        → redirect a autores
gestion/catalogo/autores.tsx      una ruta fina por tipo (search { q, page }) que pinta la pantalla
gestion/catalogo/generos.tsx      genérica de features/catalog con su `kind` (search tipado por
gestion/catalogo/sagas.tsx        ruta, sin parámetro dinámico que validar)
gestion/lecturas.tsx              search { scope: 'mine' | 'house', page }
gestion/usuarios.tsx              solo admin
gestion/cuenta.tsx                no para invitado
```

- **Rutas finas:** el archivo de ruta declara params, `validateSearch`, `beforeLoad`, `loader` y una página que compone componentes de `features/<tema>/`. La lógica y los componentes grandes van a la feature.
- **El `<main>` lo pone el layout de `/gestion`:** las páginas pintan un `div` con su relleno (las que llevan `Sidebar` lo necesitan pegado al borde).
- **`routeTree.gen.ts`** lo genera el plugin de Vite al guardar: no se edita a mano.
- **Crea cada archivo de ruta ya con su contenido:** si se crea vacío con Vite en marcha, el plugin escribe encima su plantilla (`Hello "/…"!`).

## Modo de la `StatusBar`

- Cada sección lo declara en su ruta con `staticData: { mode: 'libros' }` (tipado en `router.tsx` ampliando `StaticDataRouteOption`). Si la sección tiene subrutas, va en su `route.tsx` y las hijas (ficha, nuevo, editar) lo heredan sin repetirlo.
- El layout de `/gestion` lo lee con `useMatches` y se queda con el de la coincidencia más profunda que lo tenga.

## Search params

- **`validateSearch` con un esquema Zod.** Zod 4 implementa Standard Schema: se pasa tal cual, sin adaptador. Si el esquema lo comparten varias rutas o componentes, va a `features/<tema>/search.ts`.
- **Cada campo con `.catch()`:** una URL mal escrita cae en el valor por defecto en vez de romper la página. `page` con `z.coerce.number().int().min(1).default(1).catch(1)` (sin `.default`, `page` sería obligatorio en cada enlace y `redirect`: la entrada de `coerce` es `unknown` y `.catch()` no la vuelve opcional); los opcionales con `.optional().catch(undefined)`.
- **Los valores por defecto no se escriben en la URL:** `search: { middlewares: [stripSearchParams(defaults)] }` (`/gestion/libros`, no `/gestion/libros?page=1`).
- **Nombres:** los de la API (`q`, `authorId`, `genreId`, `sagaId`, `loaned`); los que solo son de la interfaz, en inglés (`page`, `scope`).

```ts
const bookSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  authorId: z.uuid().optional().catch(undefined),
  genreId: z.uuid().optional().catch(undefined),
  sagaId: z.uuid().optional().catch(undefined),
  loaned: z.boolean().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});
```

## De la URL a la consulta

- **Una función por listado** convierte los search params en la query de la API (`toCatalogListQuery`, `toBookListQuery`): pasa `page` a `limit`/`offset` con `toPageQuery(page, pageSize?)` de `src/lib/pagination.ts` (por defecto `PAGE_SIZE = 50`, el de la API; `offset = (page - 1) * pageSize`). Quita lo vacío (`q: ''`, que la API rechaza). El listado que pagina distinto pasa su tamaño también a `Pagination` (`pageSize`): el catálogo, `CATALOG_PAGE_SIZE = 10`, y los libros, `BOOKS_PAGE_SIZE = 10`. Vive junto al esquema de search params, en `features/<tema>/search.ts`.
- **`loaderDeps`** devuelve solo lo que usa el loader: si cambia otra cosa de la URL, el loader no se vuelve a ejecutar.

## Cambiar filtros

- `navigate({ search: (prev) => ({ ...prev, authorId, page: undefined }) })`: todo cambio de filtro vuelve a la página 1.
- **Caja de búsqueda:** su texto vive en `useState` y escribe `q` en la URL con 300 ms de espera y `replace: true`, para no llenar el historial con cada letra.

## Loader

```ts
export const Route = createFileRoute('/gestion/libros/')({
  validateSearch: bookSearchSchema,
  loaderDeps: ({ search }) => toBookListQuery(search),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(bookQueries.list(deps)),
  component: BooksPage,
});
```

- El componente lee con `useSuspenseQuery(bookQueries.list(…))` con las **mismas opciones** que el loader: los datos ya están en caché y no hay estado de carga que tratar.
- Varias consultas en una ruta: `Promise.all([...ensureQueryData])` (salen en paralelo). Así carga `libros/index.tsx` el listado y las opciones de los filtros de autor, género y saga (`bookFilterOptionsQuery(kind)`, `limit: 200`): los desplegables y los chips las leen con `useSuspenseQuery` sin estados de carga.
- Con `defaultPreload: 'intent'`, pasar el ratón por un `<Link>` ya ejecuta el loader de destino. Con `defaultPreloadStaleTime: 0`, cada preload pasa por el loader y quien decide si pedir es el `staleTime` de Query: una sola caché, en vez de que el router guarde además 30 s su propio resultado.
- Mientras carga la ruta siguiente se sigue viendo la actual; el `pendingComponent` solo aparece si tarda (por defecto, 1 s).

## Sesión y guardas

- **`gestion/route.tsx`**, en `beforeLoad`: `await context.queryClient.ensureQueryData(sessionQuery)`. Si falla con un `401` (`isApiError(error, 401)`), `throw redirect({ to: '/login', search: { redirect: location.href } })`; cualquier otro error se relanza. Si va bien, devuelve `{ user }`, que queda en el contexto de las rutas hijas.
- **Rutas por rol** (`usuarios` con `users:manage`, `cuenta` con `account:edit`): en su `beforeLoad`, `if (!can(context.user.role, acción)) throw redirect({ to: '/gestion/libros' })`.
- **Los componentes no leen el usuario del contexto** (es una foto del momento de navegar): usan `useSession()` de `features/session/`, que lee la consulta `['session']` y ve, p. ej., un cambio de nombre.
- `sessionQuery` lleva `meta: { handles401: true }`: el `401` de su primera carga lo resuelve el `beforeLoad`, no la vía global. Si ya tiene datos (se refresca al volver a la pestaña o tras invalidarla), su `401` sí va por la vía global al login (ver `datos.md`).

## Login y logout

- **`login.tsx`:** si ya hay sesión (en `beforeLoad`), redirige al destino.
- **Al entrar con éxito:** `queryClient.setQueryData(sessionQuery.queryKey, { user })` con el `user` de la respuesta y navegar a `loginDestination(redirect)` (`features/session/login-destination.ts`): el `redirect` si es válido o, si no, `/gestion/libros`.
- **Credenciales malas (`401`):** el formulario pinta «Email o contraseña incorrectos», un mensaje fijo de la web y no el `message` de la API (el `401` del login siempre significa lo mismo), y Lavi cambia el bocadillo.
- **`redirect` solo se acepta si es del mismo origen:** `new URL(redirect, location.origin).origin === location.origin`; si no, se ignora. Evita una _redirección abierta_: un enlace a nuestra web que acaba en otro sitio. Comprobar a mano que «empieza por `/` y no por `//`» no basta: los navegadores leen `\` como `/`, y `/\otro-sitio.com` es `//otro-sitio.com`.
- **El destino nunca es `/login`:** con sesión, `/login?redirect=/login` redirigiría a sí mismo sin fin; `loginDestination` lo cambia por `/gestion/libros`.
- **Logout** (`useLogout`): `POST /auth/logout`, `queryClient.clear()` y navegar a `/login`, en ese orden (con la sesión aún en caché, `/login` devolvería a `/gestion`). El `401` global hace lo mismo sin el `POST` (`redirectToLogin` de `router.tsx`, ver `datos.md`).
- **Si el logout falla** (`503`, red): aviso global y te quedas. Vaciar la caché igualmente no serviría: la cookie seguiría viva y el login te devolvería dentro.

## 404 y errores de ruta

- **Ficha que no existe:** el loader recibe un `ApiError` `404` y lanza `notFound()`; la ruta pinta su `notFoundComponent`.
  ```ts
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(bookQueries.detail(params.bookId)).catch((error) => {
      if (isApiError(error, 404)) throw notFound();
      throw error;
    }),
  ```
- **URL que no existe:** cae en el `notFoundComponent` de `__root.tsx`.
- **El resto de errores** van al `errorComponent` de la ruta: por defecto `RouteError` (`components/route-error.tsx`, `defaultErrorComponent` en `router.tsx`; ver `datos.md`).
