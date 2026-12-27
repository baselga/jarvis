# Tarea 9 — Listado de libros

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

`~/libros` deja de ser provisional: una tabla con título, autores, saga y estado de préstamo, con búsqueda `q`, filtros (préstamo, autor, género, saga) y paginación en la URL. Los filtros van en el lateral (en el móvil, tras un botón «filtros (n) ▾»), y los activos aparecen como chips que se pueden quitar. También tiene sus estados vacíos y su error. Llegan además `FilterChip`, `ToggleGroup`, `api.books.list` y las rutas provisionales de ficha, alta y edición, para que los enlaces del listado ya sean tipados y apunten a su sitio.

Guías que aplican: `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/docs/datos.md` y `apps/web/docs/diseno.md` (no se edita nada: `formularios.md` no aplica). Contrato: `docs/api-contrato.md` («Listados»). Vistas del canvas: [Libros · listado](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Libros) y [Móvil · libros](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Movil-Libros) (manda `diseno.md` donde no coincidan). Listado de referencia: `features/catalog/components/catalog-page.tsx`.

## Decisiones

- **Rutas provisionales de ficha, alta y edición** (`libros/$bookId/index.tsx`, `libros/nuevo.tsx`, `libros/$bookId/editar.tsx`, con el texto «llega en la tarea N»): los enlaces del título, «+ nuevo libro» y «editar» son tipados y no compilarían hacia una ruta que no existe. Así la tabla queda terminada ahora y las tareas 10 y 12 solo cambian el contenido de esas páginas.
- **Las opciones de los desplegables, en el loader** (`limit: 200`, el máximo de la API), en paralelo con el listado y con la consulta del catálogo (`catalogQueries.list(kind, …)`): su clave empieza por el recurso, así que crear o renombrar en el catálogo ya la invalida. El nombre del chip de un filtro activo sale de esa lista, sin estado de carga.
- **Un id de filtro que no está en la lista** (no existe o queda más allá de los 200): el chip dice «autor: desconocido» y el desplegable añade esa opción para que el `<select>` no se quede en blanco. La tabla sale vacía, que es lo que da la API. Lo de más de 200 se apunta en `docs/deuda.md`.
- **Página de 10** (`BOOKS_PAGE_SIZE = 10` en `features/books/search.ts`), no el `PAGE_SIZE` de 50 de la API: una tabla más corta se recorre mejor. El canvas dice 20; se bajó a 10 a petición tras la 9.3. Va a `toPageQuery` y a `Pagination` (`pageSize`), como hace el catálogo con el suyo.
- **Estado de préstamo en texto y color:** «prestado a X» en `warning` y «disponible» en `muted-foreground`. Ningún dato depende solo del color.
- **Orden en la saga con `Intl.NumberFormat('es-ES')`**: «Fundación · 2,5», con coma decimal como el resto de la interfaz.
- **Chips para todo lo activo, también `q`** («búsqueda: fund», como el canvas). Quitar un chip borra su parámetro y vuelve a la página 1, y `SearchBox` ya se pone al día cuando `q` cambia desde fuera. «limpiar filtros» (en el lateral) quita solo los filtros del lateral; «quitar filtros» (estado vacío) quita todo, `q` incluido.
- **«filtros (n)»** cuenta los filtros del lateral activos (préstamo, autor, género, saga), sin `q`, que ya se ve en la caja de búsqueda.
- **«limpiar filtros» solo aparece si hay algún filtro del lateral activo:** un botón que no hace nada sobra.
- **El desplegado de filtros del móvil es interfaz local** (`useState`), no URL: no es algo que se comparta ni se recargue.

## Especificación

### `packages/api-client`

- `resources/books.ts`: `booksApi(request)` con solo `list: (query: BookListQuery) => request<BookListResponse>('GET', '/books', { query })`. El resto (`get`, `create`, `update`, `delete`) llega en las tareas 10 y 12.
- `client.ts`: `books: booksApi(request)`.
- `loaned: false` tiene que llegar a la query string como `loaned=false`. Comprobar que el serializador de `query-string.ts` no lo trata como vacío; si lo hace, arreglarlo y añadir el caso a `query-string.test.ts`.

### `features/books/`

- **`search.ts`** (existe): añadir `export type BookSearchParams = z.output<typeof bookSearchSchema>` (lo que recibe la página, con `page` siempre presente; el `BookSearch` actual es `z.input`, para los enlaces de `catalog-config.ts`, y no cambia) y `toBookListQuery(search): BookListQuery`: `q` vacío o solo de espacios → `undefined`; `authorId`, `genreId`, `sagaId` y `loaned` tal cual (`false` se conserva); `...toPageQuery(page, BOOKS_PAGE_SIZE)`, con `export const BOOKS_PAGE_SIZE = 10`.
  - Helpers puros de los filtros, aquí mismo: `sidebarFilterCount(search)` (cuántos de `loaned`, `authorId`, `genreId` y `sagaId` están definidos) y `hasActiveFilters(search)` (alguno de esos o `q`).
- **`queries.ts`** (crear):
  - `bookQueries = { all: ['books'] as const, list: (query: BookListQuery) => queryOptions({ queryKey: ['books', 'list', query], queryFn: () => api.books.list(query) }) }`.
  - `FILTER_OPTIONS_QUERY = { limit: 200, offset: 0 }` y `bookFilterOptionsQuery(kind) = catalogQueries.list(kind, FILTER_OPTIONS_QUERY)`, que comparten el loader y el componente.
- **`components/books-page.tsx`** (crear): la página. Lee `useSession()` y `can(role, 'library:write')`, y la lista con `useSuspenseQuery(bookQueries.list(toBookListQuery(search)))`.
  - Maqueta: `div` `flex grow flex-col md:flex-row` con el `BookFilters` (lateral) y la columna principal (`min-w-0 flex-1`, relleno `px-4 py-4 md:px-7 md:py-5`, `gap-4`/`gap-5`).
  - Columna principal, en orden:
    1. `PageHeader title="~/libros"` con «+ nuevo libro» (`Button variant="create" asChild` + `<Link to="/gestion/libros/nuevo">`) solo con `canWrite`.
    2. `SearchBox` (placeholder «título o autor»), con `onSearch` estable (`useCallback`, como el catálogo): `navigate({ to: '.', search: (prev) => ({ ...prev, q, page: undefined }), replace: true })`.
    3. Una fila con «activos:» y los chips (solo si hay alguno activo), y a la derecha «N libros» / «1 libro» (con `total`). En el móvil, «· desliza la tabla →» detrás del contador (`md:hidden`), solo si hay filas.
    4. El contenido: la tabla o el estado vacío.
    5. `Pagination page={search.page} total={data.total} pageSize={BOOKS_PAGE_SIZE}`.
  - Estados vacíos (`EmptyState`, mismos enlaces que el catálogo con `emptyLinkClassName`):
    - Hay filas → `BookTable`.
    - `total > 0` y página sin filas → «Esta página está vacía.» + «ir a la primera».
    - Con `hasActiveFilters` → «Ningún libro cumple estos filtros.» + «quitar filtros» (`<Link to="." search={{}}>`: quita todo, `page` incluido).
    - Si no → «Aún no hay libros.» y, con `canWrite`, «+ nuevo libro» (`Button create`, enlace a `nuevo`).
  - Error: el `RouteError` por defecto (lanza el loader). Sin código propio.
- **`components/book-table.tsx`** (crear): `BookTable({ books, canWrite })` sobre `Table` (`min-w-190`, ~760 px como el canvas). Columnas: título · autores · saga · estado · y, con `canWrite`, una columna sin texto de cabecera («acciones» en `sr-only`), oculta en el móvil (`max-md:hidden` en `TableHead` y `TableCell`).
  - **título:** `<Link to="/gestion/libros/$bookId" params={{ bookId: book.id }}>` en `strong`, alto 44 px (como el enlace de fila del catálogo).
  - **autores:** nombres unidos por «, »; sin autores, «—» en `muted-foreground`.
  - **saga:** `saga.name`, más « · {orden}» si hay `sagaOrder` (formateado con `Intl.NumberFormat('es-ES')`); sin saga, «—».
  - **estado:** `activeLoan` → «prestado a {borrower}» en `text-warning`; si no, «disponible» en `text-muted-foreground`.
  - **acciones:** «editar» (`Button variant="link" asChild` + `<Link to="/gestion/libros/$bookId/editar">`).
- **`components/book-filters.tsx`** (crear): `BookFilters({ search })`, dentro de `Sidebar label="Filtros" path="~/libros · filtros"`.
  - En el móvil, un botón `outline` «filtros (n) ▾» (`md:hidden`, `aria-expanded`, `aria-controls`) despliega el contenido en el sitio. En escritorio el contenido siempre se ve (`max-md:hidden` salvo abierto) y el botón no.
  - Contenido (`flex-col gap-5`):
    - **préstamo** (`fieldset` + `legend` 12 px): `ToggleGroup type="single"` con «todos» (`undefined`), «prestados» (`true`) y «disponibles» (`false`). El valor del `ToggleGroup` es texto (`'all' | 'loaned' | 'available'`), que se traduce a `loaned`. Pulsar el elegido, que Radix deja como `''`, no hace nada: siempre hay uno elegido.
    - **autor, género, saga:** `Label` + `NativeSelect` (con `id`/`htmlFor` y `name`) con «cualquiera» (`value=""` → `undefined`) y las opciones de `bookFilterOptionsQuery(kind)` (`useSuspenseQuery`: ya están en caché). Si el id elegido no está entre ellas, se añade la opción «desconocido» con ese id.
    - **«limpiar filtros»** (`Button outline`, borde discontinuo, a todo el ancho), solo con `sidebarFilterCount > 0`: quita `loaned`, `authorId`, `genreId` y `sagaId`, y conserva `q`.
  - Todo cambio navega con `navigate({ to: '.', search: (prev) => ({ ...prev, <campo>, page: undefined }) })`, sin `replace`: cambiar un filtro es un paso del historial.
- **`components/book-active-filters.tsx`** (crear): `BookActiveFilters({ search })`, los chips en este orden: búsqueda, préstamo, autor, género, saga.
  - Textos: «búsqueda: {q}», «prestados» / «disponibles», «autor: {nombre}», «género: {nombre}», «saga: {nombre}», y «desconocido» en lugar del nombre si el id no está en la lista.
  - `aria-label` de la ×: «Quitar búsqueda», «Quitar préstamo», «Quitar autor», «Quitar género», «Quitar saga».
  - Quitar un chip navega con ese campo a `undefined` y `page: undefined`.
  - Si no hay ninguno activo, no pinta nada (tampoco «activos:»).

### Componentes compartidos

- **`components/filter-chip.tsx`** (crear): `FilterChip({ children, removeLabel, onRemove })`, según `diseno.md`: borde `primary`, 12 px, texto `strong`, y una × de 32 px en `primary` con `aria-label={removeLabel}`. Lo reutilizará el `Combobox` (tarea 11).
- **`components/ui/toggle-group.tsx`** (y `toggle.tsx`, si `shadcn add toggle-group` lo trae como dependencia): siguiendo «Añadir un componente de shadcn» de `diseno.md`. Aspecto: botones `outline` de 44 px y el elegido (`data-[state=on]`) con relleno `primary` y texto `primary-foreground`; entre ellos un hueco de 6 px (`gap-1.5`), sin bordes compartidos. `aria-pressed` lo pone Radix. Quitar del `package.json` lo que añada y no se use.
- **`/muestrario`:** secciones de `FilterChip` y `ToggleGroup`.

### Rutas

- **`routes/gestion/libros/index.tsx`** (modificar): `validateSearch`, `search.middlewares`, `loaderDeps: ({ search }) => toBookListQuery(search)`. El loader hace `Promise.all` de `ensureQueryData(bookQueries.list(deps))` y de las tres `bookFilterOptionsQuery(kind)`. El componente pinta `<BooksPage search={Route.useSearch()} />`.
- **Provisionales** (crear, cada una con su contenido desde el principio; ver `rutas.md`):
  - `libros/nuevo.tsx`: `~/libros/nuevo`, «llega en la tarea 12».
  - `libros/$bookId/index.tsx`: `~/libros`, «ficha: llega en la tarea 10».
  - `libros/$bookId/editar.tsx`: «llega en la tarea 12».
  - Las tres sin loader, con el relleno de página estándar, y sin guarda por rol (la de alta y edición la pone la tarea 12).

### Tests y entorno de test

- `src/test/server.ts`: handler por defecto `GET /api/books` → `{ books: [], total: 0 }`. Lo pide cualquier test que acabe en `/gestion/libros` (p. ej. los de sesión, que redirigen ahí).
- `src/test/fixtures.ts`: un par de `BookDetail` de ejemplo (uno prestado y con saga y orden decimal, otro disponible sin saga ni autores) si los usan varios tests. Si solo los usa `books-routes.test.tsx`, van en ese archivo.

### Documentación

- `apps/web/CLAUDE.md` («Estructura»): `books` con `search.ts` (`bookSearchSchema`, `toBookListQuery` y helpers de filtros), `queries.ts` y `components/` (`BooksPage`, `BookTable`, `BookFilters`, `BookActiveFilters`). En `routes/gestion/libros/`, las provisionales de ficha, alta y edición.
- `apps/web/docs/rutas.md`: en el árbol, nota de que `nuevo`, `$bookId/index` y `$bookId/editar` son provisionales desde la 9. En «De la URL a la consulta», los libros también paginan distinto (`BOOKS_PAGE_SIZE = 10`). Corregir de paso el «`CATALOG_PAGE_SIZE = 12`», que en el código es 10 (y el comentario «de 12 en 12» de `lib/pagination.ts`).
- `docs/deuda.md` (mejoras): «Filtros de libros con más de 200 autores, géneros o sagas», con lo que pasa, por qué importa y de dónde sale (tarea 9 de la fase 2).
- `docs/fases/fase-2-plan.md` («Notas»): qué deja hecho la 9 para la 10 y la 12 (las rutas provisionales que hay que sustituir).

## Archivos

- `packages/api-client/src/resources/books.ts` — crear: `booksApi` con `list`.
- `packages/api-client/src/client.ts` — modificar: `books`.
- `packages/api-client/src/query-string.ts` (+ test) — modificar solo si `loaned=false` no se serializa.
- `apps/web/src/features/books/search.ts` — modificar: `BOOKS_PAGE_SIZE`, `toBookListQuery`, `sidebarFilterCount`, `hasActiveFilters`, tipo de salida.
- `apps/web/src/features/books/search.test.ts` — crear.
- `apps/web/src/features/books/queries.ts` — crear: `bookQueries`, `FILTER_OPTIONS_QUERY`, `bookFilterOptionsQuery`.
- `apps/web/src/features/books/components/books-page.tsx` — crear.
- `apps/web/src/features/books/components/book-table.tsx` — crear.
- `apps/web/src/features/books/components/book-filters.tsx` — crear.
- `apps/web/src/features/books/components/book-active-filters.tsx` — crear.
- `apps/web/src/features/books/books-routes.test.tsx` — crear.
- `apps/web/src/components/filter-chip.tsx` — crear.
- `apps/web/src/components/ui/toggle-group.tsx` (y `toggle.tsx`) — crear con shadcn y retocar.
- `apps/web/src/features/showcase/components/showcase-page.tsx` — modificar: `FilterChip` y `ToggleGroup`.
- `apps/web/src/routes/gestion/libros/index.tsx` — modificar: loader y página.
- `apps/web/src/routes/gestion/libros/nuevo.tsx`, `$bookId/index.tsx`, `$bookId/editar.tsx` — crear, provisionales.
- `apps/web/src/routeTree.gen.ts` — lo regenera el plugin.
- `apps/web/src/test/server.ts` — modificar: `GET /api/books`.
- `apps/web/package.json` — solo si `shadcn add` añade algo que haya que quitar.
- Docs: `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/src/lib/pagination.ts` (comentario), `docs/deuda.md`, `docs/fases/fase-2-plan.md`.

## Subtareas

- [x] **9.1 — Datos y rutas:** `api.books.list` (y `loaned=false` en la query string), `bookQueries`, `toBookListQuery` y los helpers de filtros, las tres rutas provisionales y el handler por defecto de `/api/books`. Tests: `search.test.ts` (y `query-string.test.ts` si se toca).
- [x] **9.2 — Listado:** `BooksPage` con `PageHeader`, `SearchBox`, contador, `BookTable`, estados vacíos y `Pagination`; loader de `libros/index.tsx` (solo el listado). Tests: filas y celdas, URL → petición a la API, permisos (adulto/invitado), estados vacíos.
- [x] **9.3 — Filtros:** `ToggleGroup` y `FilterChip` (con su sección en `/muestrario`), `BookFilters` (lateral, desplegable en el móvil), `BookActiveFilters`, opciones de los desplegables en el loader, entrada en `deuda.md` y la documentación. Tests: filtros y chips.

## Tests

`search.test.ts` (lógica pura):

- [x] `toBookListQuery({ page: 1 })` → `{ limit: 10, offset: 0 }`; `page: 3` → `offset: 20`.
- [x] `q` vacío o solo de espacios → sin `q`; `q: 'fund'` se conserva.
- [x] `loaned: false` se conserva (no se trata como vacío); `authorId`, `genreId` y `sagaId` pasan tal cual.
- [x] `sidebarFilterCount` cuenta `loaned` (también `false`), `authorId`, `genreId` y `sagaId`, y no `q`; `hasActiveFilters` es verdadero solo con `q`.

`books-routes.test.tsx` (`renderRoute`, MSW):

- [x] Con dos libros, la tabla muestra el título como enlace a `/gestion/libros/$bookId`, «Isaac Asimov», «Fundación · 2,5», «prestado a Bilbo», y en el otro «—» y «disponible». El contador dice «2 libros».
- [x] `/gestion/libros?q=fund&authorId=…&loaned=false&page=2` pide `GET /api/books` con `q=fund`, `authorId`, `loaned=false`, `limit=10` y `offset=10` (se captura la URL de la petición en el handler).
- [x] **(permisos)** invitado: ni «+ nuevo libro» ni «editar»; adulto: los dos.
- [x] Sin libros ni filtros: «Aún no hay libros.»; con filtros y sin resultados: «Ningún libro cumple estos filtros.», y «quitar filtros» deja la URL en `/gestion/libros` sin search params.
- [x] (9.3) Con `genreId` de un género de la lista: chip «género: Ciencia ficción»; su «Quitar género» quita `genreId` y `page` de la URL.
- [x] (9.3) Elegir «prestados» en el `ToggleGroup` pone `loaned=true` en la URL y vuelve a la página 1; «todos» lo quita.
- [x] (9.3) Elegir un autor en el desplegable pone su `authorId`; «cualquiera» lo quita.
- [x] (9.3) `authorId` que no está en la lista: chip «autor: desconocido».
- [x] (9.3) «filtros (2) ▾» con dos filtros del lateral activos; pulsarlo cambia `aria-expanded` a `true`.

Ninguno es obligatorio por el `CLAUDE.md` raíz (los permisos de verdad están probados en la API). El de permisos sigue la regla del plan: un invitado no ve acciones de escritura.

## Conceptos nuevos

- **Filtros como estado de la URL:** cada filtro es un search param validado. Cambiarlo es navegar, y la clave de la consulta es la query de la API que sale de la URL. Con eso «atrás», recargar y compartir el enlace funcionan sin código extra.
- **Datos de apoyo en el loader:** las opciones de los filtros se cargan junto al dato principal (`Promise.all`) para que la página no tenga estados de carga parciales. Es lo contrario de las «consultas secundarias» con `useQuery` de `datos.md`, que conviene cuando lo secundario cambia con lo que escribe el usuario (combobox).

## Fuera de alcance

- Ficha del libro y borrarlo: tarea 10 (aquí, solo su ruta provisional).
- Formulario de alta y edición, y su guarda por rol: tarea 12 (aquí, sus rutas provisionales).
- Estado de lectura en el listado: no existe en la API (`docs/deuda.md`).
- Ordenar por columna: la API ordena por título y no admite otro orden.
- Atajos de teclado (`/` para buscar, `n` para nuevo): tarea 17.

## Registro de implementación

### 9.1 — Datos y rutas

- Archivos: `packages/api-client/src/resources/books.ts` (creado), `packages/api-client/src/client.ts`, `apps/web/src/features/books/search.ts`, `apps/web/src/features/books/search.test.ts` (creado), `apps/web/src/features/books/queries.ts` (creado), `apps/web/src/routes/gestion/libros/nuevo.tsx`, `$bookId/index.tsx` y `$bookId/editar.tsx` (creados), `apps/web/src/routeTree.gen.ts` (regenerado), `apps/web/src/test/server.ts`.
- `query-string.ts` no se toca: ya serializaba `loaned=false` y lo cubría un caso de `query-string.test.ts` («convierte números y booleanos…»).
- `sidebarFilterCount` recibe `Partial<BookSearchParams>` (no un `Pick` de los cuatro campos) para poder pasarle el `search` entero sin conversiones; solo lee los cuatro del lateral.
- `hasActiveFilters` trata un `q` de solo espacios como inactivo, igual que `toBookListQuery` (si no, saldría «Ningún libro cumple estos filtros» sin filtro real).
- Docker (OrbStack) no estaba levantado: el árbol de rutas se regeneró con Vitest (carga el plugin de `vite.config.ts`) y no se ejecutaron los tests de `apps/api` (no se ha tocado).

### 9.2 — Listado

- Archivos: `apps/web/src/features/books/components/books-page.tsx` y `book-table.tsx` (creados), `apps/web/src/features/books/books-routes.test.tsx` (creado), `apps/web/src/routes/gestion/libros/index.tsx`.
- La fila del contador ya es `justify-between` con el contador en `ml-auto`, para que en la 9.3 los chips («activos:») entren a la izquierda sin tocarla. La maqueta `flex grow flex-col md:flex-row` ya está, pero sin `BookFilters` (llega en la 9.3).
- Los fixtures de libros van en `books-routes.test.tsx`: solo los usa ese archivo.
- «quitar filtros» se prueba con `searchStr === ''` tras pulsarlo (y el estado vacío pasa a «Aún no hay libros.»).
- A mirar: la columna «editar» con `max-md:hidden` en `TableHead` y `TableCell`; en jsdom no se comprueba (no hay CSS), solo que existe con `canWrite`.
- Docker (OrbStack) seguía parado: no se ejecutaron los tests de `apps/api` (no se ha tocado); los de web y api-client, sí.

### 9.3 — Filtros

- Archivos: `apps/web/src/components/ui/toggle.tsx` y `toggle-group.tsx` (creados con `shadcn add` y reescritos), `apps/web/src/components/filter-chip.tsx`, `apps/web/src/features/books/components/book-filters.tsx` y `book-active-filters.tsx` (creados), `books-page.tsx`, `apps/web/src/routes/gestion/libros/index.tsx`, `apps/web/src/features/showcase/components/showcase-page.tsx`, `apps/web/src/features/books/books-routes.test.tsx`, `apps/web/src/lib/pagination.ts` (comentario); docs: `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/docs/diseno.md`, `docs/deuda.md`, `docs/fases/fase-2-plan.md`.
- `shadcn add toggle-group` trajo `toggle.tsx` y añadió `cn` al `package.json` (y al lockfile): ambos restaurados, sin cambios de dependencias. Los dos componentes se han simplificado: sin variantes de tamaño ni `spacing`/`orientation` (un solo aspecto, `outline` de 44 px), y la clase común es `toggleClassName` de `toggle.tsx` en vez de `cva` (no hay variantes).
- **Desviación:** Radix, con `type="single"`, no pone `aria-pressed`, sino `role="radiogroup"` en el grupo y `role="radio"` + `aria-checked` en cada botón (su semántica para «uno de varios»). Se deja así; los tests buscan `radio` y la línea de accesibilidad de `diseno.md` lo recoge.
- `book-filters.tsx` exporta, además del componente, `catalogFilters` (tipo → campo de la URL y etiqueta), `catalogOptionName` y `useSetBookFilters`, que usa también `BookActiveFilters`: una sola tabla para desplegables y chips, y una sola forma de navegar (sin `replace`, `page: undefined`).
- El botón «filtros (n) ▾» lleva el «▾» en `aria-hidden` (como el menú del `TopNav`): su nombre accesible es «filtros (2)», y el test lo busca así.
- El loader devuelve el `Promise.all` (listado + `catalogKinds.map(bookFilterOptionsQuery)`); los componentes leen cada lista con `useSuspenseQuery` en un subcomponente por tipo (`CatalogFilterSelect`, `CatalogChip`), para no llamar hooks dentro de un `map`.
- A mirar: en el móvil, el botón «filtros» va dentro del `Sidebar` (bajo «~/libros · filtros»), no en la fila de los chips como en el canvas, según la especificación; y `max-md:hidden` del contenido plegado no se comprueba en jsdom.
- Docker (OrbStack) seguía parado: no se ejecutaron los tests de `apps/api` (no se ha tocado); los de web, sí.

### Cambio acordado tras la 9.3: 10 libros por página

- `BOOKS_PAGE_SIZE` pasa de 20 a 10 a petición del usuario (decisión y tests de la especificación actualizados). Archivos: `features/books/search.ts`, `search.test.ts`, `books-routes.test.tsx`, `lib/pagination.ts` (comentario), `apps/web/docs/rutas.md`. Se aparta del canvas («20 por página»).

### Mejoras de la revisión (R1 y R4)

- R1: `catalogFilters`, `catalogOptionName`, `useSetBookFilters` (y los tipos `SidebarFilters`, solo interno, y `CatalogFilterField`) pasan a `apps/web/src/features/books/book-filters.ts` (creado, sin JSX); `components/book-filters.tsx` y `book-active-filters.tsx` los importan de ahí. `apps/web/CLAUDE.md` (estructura de `books`) lo recoge.
- R4: `EmptyStateLink` en `apps/web/src/components/empty-state.tsx`, con `createLink` como `SidebarLink` (no se exporta la clase: sería una exportación que no es componente, lo mismo que corrige R1). Lo usan `books-page.tsx`, `catalog-page.tsx` (ya sin `Link` ni `emptyLinkClassName`) y la sección «estado vacío» del muestrario, que antes usaba `Button variant="link"`. `apps/web/docs/diseno.md` (inventario y «Estado vacío») lo menciona.
- A mirar: el muestrario cambia de aspecto en «quitar filtros» (ahora el mismo enlace que en las pantallas reales).
- Tests de web en verde (98); los de `apps/api` no se ejecutan (no se ha tocado).

## Revisión

Resultado: lista para terminar (segunda vuelta: R1, R3 y R4 aplicadas y comprobadas, sin propuestas nuevas; typecheck, lint, formato y tests de api, api-client y web en verde).

- [x] **R1 · recomendable · `apps/web/src/features/books/components/book-filters.tsx:20-46`** — el archivo del componente exporta también `catalogFilters`, `catalogOptionName` y `useSetBookFilters`, que usa `BookActiveFilters` → moverlos a `features/books/book-filters.ts` (sin JSX), y que `book-filters.tsx` y `book-active-filters.tsx` los importen de ahí. Con exportaciones que no son componentes, Fast Refresh de Vite no puede actualizar el módulo en caliente y recarga la página entera al editarlo; y la configuración compartida queda fuera de un componente concreto, como `catalog-config.ts`. (aceptada)
- [ ] **R2 · opcional · trivial · `apps/web/src/components/ui/toggle.tsx:11-19`** — `Toggle` no se usa en ningún sitio ni tiene sección en `/muestrario` (solo se usa `toggleClassName`) → quitar el componente y dejar en el archivo solo `toggleClassName`. Código muerto que, según `CLAUDE.md`, obligaría a tener su sección en el muestrario. (descartada: no aceptada en la revisión)
- [x] **R3 · opcional · trivial · `apps/web/src/features/books/components/book-active-filters.tsx:15`** — `search.q?.trim() ? search.q : undefined` repite por tercera vez la regla «un `q` de solo espacios no es búsqueda» (`toBookListQuery`, `hasActiveFilters`) → una función `activeQuery(q)` en `search.ts` que usen los tres. Una sola definición de la regla. (aceptada)
- [x] **R4 · opcional · `apps/web/src/features/books/components/books-page.tsx:24`** — `emptyLinkClassName` está copiado de `catalog-page.tsx`, y los listados de préstamos y usuarios lo copiarían otra vez → exportar un `EmptyStateLink` (o la clase) desde `components/empty-state.tsx` y usarlo en los dos. Toca un compartido y dos features: no es trivial. (aceptada)

## Cierre

- **Documentado:** `apps/web/CLAUDE.md` (estructura de `books`, rutas provisionales de `libros/`, `toggle` y `toggle-group`, `filter-chip`); `apps/web/docs/rutas.md` (rutas provisionales, `BOOKS_PAGE_SIZE = 10` y el `CATALOG_PAGE_SIZE` corregido, opciones de los filtros en el loader); `apps/web/docs/diseno.md` (`EmptyStateLink`, `role="radio"` + `aria-checked` del `ToggleGroup` `type="single"`); comentario de `lib/pagination.ts`; «Notas» de `fase-2-plan.md` (rutas provisionales para la 10 y la 12, listado con filtros de referencia y limpieza de las notas de la 9).
- **Deuda:** `docs/deuda.md`, «Filtros de libros con más de 200 autores, géneros o sagas» (se resolvería con la `Combobox` de la 11).
- **Pendiente para otras tareas:** la 10 sustituye `libros/$bookId/index.tsx`; la 12, `libros/nuevo.tsx` y `libros/$bookId/editar.tsx`, y les pone la guarda por rol. `api.books` solo tiene `list` y `bookQueries` solo `all` y `list`.
- **Desviaciones del canvas que conviene mirar en el uso real:** 10 libros por página (el canvas dice 20) y, en el móvil, el botón «filtros» dentro del `Sidebar` en vez de en la fila de los chips.
