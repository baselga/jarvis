# Tarea 8 — Catálogo (autores, géneros y sagas)

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

Sección `~/catálogo` con una pantalla genérica que sirve para autores, géneros y sagas. Cada una tiene un listado con búsqueda y paginación en la URL. Quien puede escribir también puede crear, renombrar en la fila y borrar (con confirmación). El lateral muestra cuántos hay de cada tipo, y pulsar un nombre abre `~/libros` filtrado por él. De paso llegan los componentes compartidos de listado (`Table`, `SearchBox`, `Pagination`, `EmptyState`, `ConfirmDialog`), que reutilizan las tareas siguientes.

Guías que aplican: `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/docs/datos.md`, `apps/web/docs/formularios.md` y `apps/web/docs/diseno.md`. Contrato: `docs/api-contrato.md` (listados, errores). Vista del canvas: [Catálogo](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Catalogo) (manda `diseno.md` donde no coincidan).

## Decisiones

- **Una pantalla genérica configurada por tipo** (`CatalogKind = 'authors' | 'genres' | 'sagas'`). Los tres solo tienen `id` y `name`, así que solo cambian los textos, el recurso de la API y el filtro de libros.
- **Textos completos por tipo en la configuración**, no un «género gramatical» con plantillas: «+ nueva saga…» y «Saga «X» creada» frente a «+ nuevo autor…». Se lee mejor que armar frases.
- **Consultas y mutaciones genéricas por tipo**: `catalogQueries.list(kind, query)` y los hooks `useCreateCatalogItem(kind)`, `useRenameCatalogItem(kind)` y `useDeleteCatalogItem(kind)`. Es una excepción documentada a `<recurso>Queries` / `use<Verbo><Recurso>`: tres copias idénticas no aportarían nada. La clave sigue empezando por el recurso (`['authors', 'list', query]`), así que la tabla de invalidación de `datos.md` vale tal cual.
- **El `queryFn` normaliza la respuesta a `{ items, total }`**: sin eso, el componente genérico tendría que distinguir `authors`, `genres` y `sagas`. La combobox de la tarea 11 reutilizará estas mismas consultas.
- **`bookSearchSchema` se adelanta a esta tarea** (`features/books/search.ts`) y lo usa el `validateSearch` del listado provisional de libros: así el enlace `<Link to="/gestion/libros" search={{ authorId }}>` es tipado y la URL ya es la buena. La tarea 9 solo pinta el listado.
- **Contadores del lateral** con tres consultas `limit: 1` (solo para leer `total`) en el loader de `catalogo/route.tsx`, que pasa a ser el layout (`Sidebar` + `<Outlet>`). Su clave (`['authors', 'list', { limit: 1, offset: 0 }]`) se invalida por el prefijo del recurso al crear o borrar, sin código extra.
- **`page` → `limit`/`offset` en un helper compartido** (`src/lib/pagination.ts`: `PAGE_SIZE = 50`, `toPageQuery`, `pageItems`): lo usarán todos los listados (libros, lecturas). `toBookListQuery` de la 9 lo reutilizará.
- **El catálogo pagina de 12 en 12** (`CATALOG_PAGE_SIZE` en `features/catalog/search.ts`; decidido tras implementar): son solo nombres. `toPageQuery` recibe el tamaño (por defecto `PAGE_SIZE`) y `CatalogPage` lo pasa también a `Pagination`.
- **Paginación con enlaces, no botones**: cambiar de página es navegar (cambia la URL); con `<Link>`, abrir en otra pestaña y la accesibilidad salen gratis.
- **Una sola fila en edición a la vez** (`useState` con el id en la página): abrir «renombrar» en otra fila cierra la anterior sin guardar.
- **Renombrar sin cambios no hace petición**: si el nombre, ya recortado, es el mismo, solo cierra la fila.
- **En el móvil, el catálogo conserva la columna de acciones**: la regla de quitarla en el móvil (`diseno.md`) da por hecho que hay una ficha desde la que editar, y el catálogo no la tiene.
- **Borrar la única fila de una página que no es la primera** te lleva a la anterior (`replace`), para no quedarte en una página vacía.
- **La confirmación de borrar no da cifras**: la API no dice cuántos libros tiene un autor. Si tiene libros, el `409` sale como aviso (`diseno.md`).

## Especificación

### `packages/api-client` (8.1)

En `resources/authors.ts`, `genres.ts` y `sagas.ts` (mismo patrón que `auth.ts`), registrados en `client.ts` como `api.authors`, `api.genres` y `api.sagas`:

| función                | petición                 | tipos (`@jarvis/schemas`)                         |
| ---------------------- | ------------------------ | ------------------------------------------------- |
| `list(query)`          | `GET /authors?…`         | `AuthorListQuery` → `AuthorListResponse`          |
| `create(body)`         | `POST /authors`          | `CreateAuthorRequest` → `Author` (`201`)          |
| `update(id, body)`     | `PATCH /authors/:id`     | `UpdateAuthorRequest` → `Author`                  |
| `delete(id)`           | `DELETE /authors/:id`    | → `void` (`204`)                                  |

Igual con `Genre*` en `/genres` y `Saga*` en `/sagas`. Sin `get`, que no se usa todavía.

### `src/lib/pagination.ts` (8.2)

- `PAGE_SIZE = 50` (el valor por defecto de la API).
- `toPageQuery(page: number, pageSize = PAGE_SIZE): { limit: number; offset: number }` → `{ limit: pageSize, offset: (page - 1) * pageSize }`.
- `pageItems(current: number, totalPages: number): (number | '…')[]`: con 7 páginas o menos, todas; con más, la primera, la última y la actual ±1, con `'…'` en cada hueco. Ejemplos: `(1, 3)` → `[1, 2, 3]`; `(5, 10)` → `[1, '…', 4, 5, 6, '…', 10]`; `(1, 10)` → `[1, 2, '…', 10]`; `(10, 10)` → `[1, '…', 9, 10]`.

### Componentes compartidos (8.2)

Según el inventario de `diseno.md`, con su sección en `/muestrario`:

- **`Table`** (`components/ui/table.tsx`): `shadcn add table` retocado según «Añadir un componente de shadcn». Cabecera de 32 px; filas de 44 px con borde punteado (sin borde en la última); celdas con 12 px de relleno lateral; caja con borde y `overflow-x: auto`. El ancho mínimo lo pone cada tabla.
- **`SearchBox`** (`components/search-box.tsx`):
  - Props: `value` (el `q` de la URL), `onSearch(q: string | undefined)` y `placeholder`.
  - El texto vive en `useState` y llama a `onSearch` 300 ms después de la última tecla. El texto vacío o solo con espacios se manda como `undefined`.
  - Si `value` cambia desde fuera (p. ej. «quitar búsqueda»), el texto se actualiza.
  - Aspecto: etiqueta «buscar ›» (en el móvil, «›» con `aria-label="Buscar"`) e `input type="search"`.
- **`Pagination`** (`components/pagination.tsx`):
  - Props: `page`, `total` y `pageSize` (por defecto `PAGE_SIZE`).
  - Es un `nav aria-label="Páginas"`. Cada página es un `<Link to="." search={(prev) => ({ ...prev, page })}>` que conserva el resto de la URL; la página 1 se escribe como `page: undefined`. Si el tipado de `to="."` no lo permite, una prop `linkProps(page)` que ponga la página.
  - Contenido: «‹ anterior», los números de `pageItems` (el actual con relleno `primary`, `aria-current="page"` y sin enlace; «…» como texto) y «siguiente ›». En los extremos, «anterior» y «siguiente» se pintan como texto `muted-foreground`, no como enlace.
  - A la derecha, el rango «51–100 de 138».
  - Con una sola página, solo el rango. Con `total` 0, nada.
  - En el móvil, «‹ · actual · ›».
- **`EmptyState`** (`components/empty-state.tsx`): nota con borde discontinuo; `children` (el texto) y `action?` (un enlace o botón).
- **`ConfirmDialog`** (`components/confirm-dialog.tsx`), sobre `AlertDialog`:
  - Props: `open`, `onOpenChange`, `title`, `children` (consecuencias), `confirmLabel = 'borrar'`, `pendingLabel = 'borrando…'` y `onConfirm: () => Promise<unknown>`.
  - «borrar» hace `preventDefault` para que el diálogo no se cierre solo. Mientras `onConfirm` está pendiente, los dos botones se deshabilitan y «borrar» pasa a `pendingLabel`.
  - Al terminar, bien o mal, se cierra. El error ya lo avisa la vía global de mutaciones.
  - El foco empieza en «cancelar ⎋», que es lo que hace Radix por defecto.
- **`components/ui/alert-dialog.tsx`**: corregir el comentario de la línea 9. Lo que pone el foco en «cancelar» es Radix, no `ConfirmDialog` (nota del plan).
- **`/muestrario`**:
  - Secciones nuevas: tabla, buscador, paginación (1 página, 3 y 10, en la 5) y estado vacío.
  - La sección «confirmación» pasa a usar `ConfirmDialog`, con un `onConfirm` que espera 1 s para que se vea el estado pendiente.

### Rutas (8.3)

```
gestion/catalogo/route.tsx    staticData { mode: 'catálogo' } (ya está) + loader con los 3 contadores + component:
                              Sidebar(label «Catálogo», path «~/catálogo») con SidebarNav(label «Tipos») de 3 SidebarLink
                              (autores · géneros · sagas, con count) y <Outlet>; en md, en fila; en el móvil, el lateral arriba.
gestion/catalogo/index.tsx    beforeLoad → redirect a /gestion/catalogo/autores (sustituye la página provisional).
gestion/catalogo/autores.tsx  validateSearch: catalogSearchSchema; search.middlewares: [stripSearchParams(catalogSearchDefaults)];
gestion/catalogo/generos.tsx  loaderDeps: toCatalogListQuery(search); loader: ensureQueryData(catalogQueries.list(kind, deps));
gestion/catalogo/sagas.tsx    component: <CatalogPage kind=… search={Route.useSearch()} />.
gestion/libros/index.tsx      añade validateSearch: bookSearchSchema y stripSearchParams(bookSearchDefaults); la página sigue provisional.
```

- **`features/catalog/search.ts`**:
  - `catalogSearchSchema = z.object({ q: z.string().optional().catch(undefined), page: z.coerce.number().int().min(1).default(1).catch(1) })` (`.default` vuelve `page` opcional al enlazar: en Zod 4, `coerce` tiene entrada `unknown` y `.catch()` sola la deja obligatoria) y `catalogSearchDefaults = { page: 1 }`.
  - `CATALOG_PAGE_SIZE = 12` y `toCatalogListQuery(search)` → `{ q, ...toPageQuery(page, CATALOG_PAGE_SIZE) }`, con `q` vacío o solo de espacios convertido en `undefined`: la API lo rechaza con `min(1)`.
- **`features/books/search.ts`**: `bookSearchSchema` (el de `rutas.md`) y `bookSearchDefaults = { page: 1 }`. Sin `toBookListQuery`, que llega en la 9.

### Datos (8.3)

En `features/catalog/queries.ts`:

- `catalogQueries.list(kind, query: CatalogListQuery)` → `queryOptions({ queryKey: [kind, 'list', query], queryFn })`. El `queryFn` llama a `api[kind].list(query)` y devuelve `{ items, total }`. `CatalogListQuery` es el tipo de salida común de los tres esquemas de listado (`AuthorListQuery`; los tres son iguales) y `CatalogItem` es `Author` (`{ id, name }`).
- Mutaciones:
  - `useCreateCatalogItem(kind)`: `{ name }` → `api[kind].create`.
  - `useRenameCatalogItem(kind)`: `{ id, name }` → `api[kind].update(id, { name })`.
  - `useDeleteCatalogItem(kind)`: `id` → `api[kind].delete`.
- `onSuccess` de las tres: `Promise.all` de invalidar `[kind]` y `['books']` (tabla de `datos.md`).
- `meta: { handlesErrors: true }` solo en crear y renombrar, porque son formularios. Borrar deja los errores a la vía global: el `409` sale como aviso con el `message` de la API.

### Configuración por tipo (`features/catalog/catalog-config.ts`)

Un `Record<CatalogKind, CatalogConfig>` con:

- Ruta: `to` (`'/gestion/catalogo/autores'`…) y `title` (`'~/catálogo/autores'`, `'~/catálogo/géneros'`, `'~/catálogo/sagas'`).
- Textos del lateral: `navLabel` (`'autores'`…).
- Formulario: `formSchema`, derivado de `Create<X>RequestSchema` (el de cada tipo).
- Textos de la interfaz:
  - `createPlaceholder` («+ nuevo autor…», «+ nuevo género…», «+ nueva saga…»), que también es la etiqueta oculta del campo, sin «+» ni «…».
  - `created(name)` («Autor «X» creado» / «Saga «X» creada»), `renamed(name)` («… renombrado/a») y `deleted(name)` («… borrado/a»).
  - `empty` («Aún no hay autores.») y `noMatch(q)` («Ningún autor contiene «X».» / «Ninguna saga…»).
- Filtro de libros: `bookSearch(id)` → `{ authorId: id }` / `{ genreId: id }` / `{ sagaId: id }`, con el tipo de `bookSearchSchema`.

### Formulario (`features/catalog/catalog-name-form.ts`)

- El esquema de cada tipo es su `Create<X>RequestSchema` (`{ name }` con `trim`, `min(1)` y `max(200)`), así que las reglas son las de la API. Aquí van el tipo de entrada y el de salida comunes que usan los dos formularios.
- No hace falta convertir nada: la salida ya va recortada.

### Página (`features/catalog/components/`)

**`CatalogPage({ kind, search })`**: `div` con relleno (`px-4 py-4 md:px-7 md:py-5`) y, de arriba abajo:

1. `PageHeader` con `title`.
2. Una fila con `flex-wrap`:
   - `SearchBox`: navega con `{ q, page: undefined }`, `replace: true`.
   - `CatalogCreateForm`, solo con `can(role, 'library:write')`.
3. `CatalogTable`, o un `EmptyState`:
   - Sin `q` y `total` 0: `empty`.
   - Con `q` y sin resultados: `noMatch(q)` y el enlace «quitar búsqueda» (`q: undefined`).
   - `items` vacío con `total > 0` (una `page` de más en la URL): «Esta página está vacía.» y el enlace «ir a la primera».
4. `Pagination` con `pageSize={CATALOG_PAGE_SIZE}`.

Los datos salen de `useSuspenseQuery(catalogQueries.list(kind, toCatalogListQuery(search)))` y el rol, de `useSession()`.

**`CatalogCreateForm`**:

- Campo con borde discontinuo y etiqueta oculta, más el botón «crear ⏎» (`default`, `type="submit"`), que pasa a «creando…» mientras se envía.
- Al terminar bien: `reset()` y aviso `created(name)`.
- Errores de la API:
  - `400` / `409`: caja `role="alert"` debajo del formulario.
  - El de un campo vacío: debajo del campo, como cualquier error de campo.
  - El resto: aviso.

**`CatalogTable`**:

- Una `Table` con un ancho mínimo de unos 360 px y las columnas «nombre» y, con `library:write`, «acciones».
- El nombre es un `<Link to="/gestion/libros" search={bookSearch(id)}>` en `strong`, de 44 px.
- Acciones: «renombrar» y «borrar» (`Button` `link`).
- La fila en edición es `CatalogRenameRow`. La página es la dueña del `useState` del id en edición y del elemento a borrar.

**`CatalogRenameRow`**:

- Una `<tr>` con fondo `surface` y contorno `primary`, y dentro una `<td colSpan>` con el `<form>`: etiqueta «renombrar» (visible) unida al campo, el campo con el nombre actual (`defaultValues`) y el foco puesto, «guardar ⏎» y «cancelar» (`outline`).
- Esc (en el formulario) o «cancelar» cierran la fila sin guardar.
- El error del campo y el `root.server` (`400`/`409`) van debajo, dentro de la fila.
- Al terminar bien: aviso `renamed(name)` y la fila se cierra.

**Borrar**:

- `ConfirmDialog` con el título «¿borrar «X»?» y el cuerpo «No se puede deshacer.».
- Al terminar bien:
  - Aviso `deleted(name)`.
  - Si era la única fila y `page > 1`, `navigate({ search: (p) => ({ ...p, page: page - 1 }), replace: true })`.
- Con `409` u otro error: el diálogo se cierra y sale el aviso de la vía global.

**Lateral** (en `catalogo/route.tsx`): `useSuspenseQuery` de las tres consultas `catalogQueries.list(kind, { limit: 1, offset: 0 })`, con las mismas opciones que su loader. Cada `SidebarLink` lleva `count={total}`.

### Tests: respuestas por defecto (`src/test/server.ts`)

Se añaden listados vacíos a los handlers por defecto: `GET /api/authors`, `/api/genres` y `/api/sagas` responden `{ <recurso>: [], total: 0 }`. Sin ellos, el test de `app-shell` que abre `/gestion/catalogo` fallaría por `onUnhandledFrame: 'error'` (la redirección carga autores y los contadores).

## Archivos

- `packages/api-client/src/resources/authors.ts` — crear: `authorsApi` (`list`, `create`, `update`, `delete`).
- `packages/api-client/src/resources/genres.ts` — crear: `genresApi`.
- `packages/api-client/src/resources/sagas.ts` — crear: `sagasApi`.
- `packages/api-client/src/client.ts` — modificar: registrar `authors`, `genres` y `sagas`.
- `apps/web/src/lib/pagination.ts` — crear: `PAGE_SIZE`, `toPageQuery` y `pageItems`.
- `apps/web/src/lib/pagination.test.ts` — crear.
- `apps/web/src/components/ui/table.tsx` — crear (`shadcn add table`) y retocar.
- `apps/web/src/components/ui/alert-dialog.tsx` — modificar: el comentario del foco.
- `apps/web/src/components/search-box.tsx` — crear.
- `apps/web/src/components/pagination.tsx` — crear.
- `apps/web/src/components/empty-state.tsx` — crear.
- `apps/web/src/components/confirm-dialog.tsx` — crear.
- `apps/web/src/features/showcase/components/showcase-page.tsx` — modificar: secciones nuevas; la de confirmación pasa a `ConfirmDialog`.
- `apps/web/package.json` — solo si `shadcn add` mete dependencias que haya que quitar.
- `apps/web/src/features/books/search.ts` — crear: `bookSearchSchema` y `bookSearchDefaults`.
- `apps/web/src/features/catalog/search.ts` — crear: `catalogSearchSchema`, `catalogSearchDefaults` y `toCatalogListQuery`.
- `apps/web/src/features/catalog/queries.ts` — crear: `catalogQueries` y los tres hooks de mutación.
- `apps/web/src/features/catalog/catalog-config.ts` — crear: `CatalogKind` y la configuración por tipo.
- `apps/web/src/features/catalog/catalog-name-form.ts` — crear: los tipos del formulario de nombre.
- `apps/web/src/features/catalog/components/catalog-page.tsx` — crear.
- `apps/web/src/features/catalog/components/catalog-create-form.tsx` — crear.
- `apps/web/src/features/catalog/components/catalog-table.tsx` — crear.
- `apps/web/src/features/catalog/components/catalog-rename-row.tsx` — crear.
- `apps/web/src/features/catalog/catalog-routes.test.tsx` — crear.
- `apps/web/src/routes/gestion/catalogo/route.tsx` — modificar: el loader de los contadores y el layout con `Sidebar`.
- `apps/web/src/routes/gestion/catalogo/index.tsx` — modificar: el redirect a autores.
- `apps/web/src/routes/gestion/catalogo/autores.tsx`, `generos.tsx` y `sagas.tsx` — crear.
- `apps/web/src/routes/gestion/libros/index.tsx` — modificar: `validateSearch` y `stripSearchParams`.
- `apps/web/src/routeTree.gen.ts` — lo regenera el plugin.
- `apps/web/src/test/server.ts` — modificar: los listados vacíos por defecto.
- Documentación:
  - `apps/web/docs/rutas.md`: árbol de `catalogo/` (layout con loader), `lib/pagination.ts` en «De la URL a la consulta» y `features/books/search.ts`.
  - `apps/web/docs/datos.md`: la excepción de nombres genéricos del catálogo y la normalización a `{ items, total }`.
  - `apps/web/docs/diseno.md`: `Pagination` con enlaces y extremos como texto, y que el catálogo conserva las acciones en el móvil.
  - `apps/web/CLAUDE.md`: «Estructura» (`lib/pagination.ts`, `features/catalog`).

## Subtareas

- [x] **8.1 — Cliente de catálogo:** `api.authors`, `api.genres` y `api.sagas` en `packages/api-client`. Tests: ninguno (lo común ya está probado en el núcleo); typecheck.
- [x] **8.2 — Componentes de listado:** `lib/pagination.ts`, `Table`, `SearchBox`, `Pagination`, `EmptyState` y `ConfirmDialog`, más el comentario de `alert-dialog.tsx`, el muestrario y su parte de `diseno.md`. Tests: `lib/pagination.test.ts`.
- [x] **8.3 — Pantalla de catálogo:** búsqueda de libros adelantada, `features/catalog`, rutas, contadores, handlers por defecto y documentación. Tests: `catalog-routes.test.tsx`.

## Tests

- [x] `toPageQuery(1)` → `{ limit: 50, offset: 0 }`; `toPageQuery(3)` → `{ limit: 50, offset: 100 }`; `toPageQuery(3, 12)` → `{ limit: 12, offset: 24 }`.
- [x] `pageItems` con 7 páginas o menos devuelve todas (`(1, 3)` → `[1, 2, 3]`; `(4, 7)` → `[1…7]`).
- [x] `pageItems(5, 10)` → `[1, '…', 4, 5, 6, '…', 10]`; `(1, 10)` → `[1, 2, '…', 10]`; `(10, 10)` → `[1, '…', 9, 10]`; `(3, 10)` → `[1, 2, 3, 4, '…', 10]` (sin «…» entre 1 y 2).
- [x] **(permisos)** El invitado en `/gestion/catalogo/autores` ve los nombres y no ve el campo de crear, «renombrar» ni «borrar».
- [x] **(permisos)** El adulto en `/gestion/catalogo/autores` ve el campo de crear, «renombrar» y «borrar».
- [x] `/gestion/catalogo` lleva a `/gestion/catalogo/autores`.
- [x] El test existente de `app-shell` («2:catálogo*» activa) sigue en verde con los handlers por defecto.

## Conceptos nuevos

- **Paginación por `limit`/`offset` desde la URL:** la página vive en la URL y se traduce a `limit`/`offset` justo antes de pedir; la caché guarda lo que se pidió de verdad, así que dos pantallas con la misma página la comparten.
- **Normalizar la respuesta en el `queryFn`:** la caché puede guardar una forma más cómoda que la de la API (`{ items, total }`) si así un componente sirve para varios recursos; el coste es que esa caché ya no es «la respuesta tal cual».
- **Consultas de recuento con `limit: 1`:** sin un endpoint de recuento, se pide la página más pequeña posible y se lee `total`. Invalidarla por el prefijo del recurso la mantiene al día sin código extra.
- **Búsqueda con espera entre teclas (debounce) y `replace`:** el texto se escribe en la URL 300 ms después de la última tecla y sustituyendo la entrada del historial, para no hacer una petición ni dejar un paso atrás por cada letra.

## Fuera de alcance

- Pintar el listado de libros filtrado: la URL ya llega bien, pero la página sigue provisional hasta la tarea 9.
- Ficha de autor, género o saga (con sus libros): no está en el plan; los libros de un autor se ven en el listado filtrado.
- Cuántos libros tiene cada autor, en la tabla o en la confirmación: la API no lo da. Si hace falta, se apunta en `docs/deuda.md`.
- Atajos de teclado (`/` buscar, `n` nuevo): tarea 17.

## Registro de implementación

- **8.1 — Cliente de catálogo.** Creados `packages/api-client/src/resources/authors.ts`, `genres.ts` y `sagas.ts` (`list`, `create`, `update`, `delete`, ids con `encodeURIComponent`); registrados en `src/client.ts` como `api.authors`, `api.genres` y `api.sagas`. Sin desviaciones. A mirar: la especificación pide no añadir tests, pero el `CLAUDE.md` del paquete dice que cada recurso lleva tests de método y ruta; decidir en la revisión si se añaden.

- **8.2 — Componentes de listado.** Creados `apps/web/src/lib/pagination.ts` (+ `pagination.test.ts`), `src/components/ui/table.tsx` (`shadcn add table` retocado: `cn` de `@/lib/utils`, sin `TableFooter` ni `TableCaption`, sin hover ni transiciones; alto en las celdas, 32/44 px), `src/components/search-box.tsx`, `pagination.tsx`, `empty-state.tsx` y `confirm-dialog.tsx`. Modificados `components/ui/alert-dialog.tsx` (comentario del foco), `features/showcase/components/showcase-page.tsx` (tabla, buscador, paginación 1/3/10 páginas, estado vacío; confirmación con `ConfirmDialog` y 1 s de espera) y `docs/diseno.md` (`Pagination` con enlaces y extremos como texto; el catálogo conserva las acciones en el móvil). `shadcn add` metió `cn` en `package.json`: quitado (el `package.json` y el lockfile quedan como estaban, sin reconstruir el contenedor). Desviaciones:
  - `SearchBox` acepta además `className` (el ancho lo pone quien lo usa). El campo lleva `aria-label="Buscar"` y la etiqueta visible («buscar ›», en el móvil «›») queda como texto unido por `htmlFor`: así el nombre accesible es el mismo en todos los tamaños.
  - La espera de 300 ms va en un efecto que depende de `[text, value, onSearch]`: un cambio desde fuera (que pone el texto al día durante el render) cancela la espera pendiente sin tocar refs en el render (lo prohíbe el lint de React). Si `onSearch` cambia de identidad en cada render del padre, la espera se reinicia; en la práctica el padre no se vuelve a pintar mientras se escribe.
  - En `Pagination`, «anterior»/«siguiente» se esconden en el móvil con `sr-only` (siguen en el nombre accesible) en vez de quitarse. Con una `page` de más (fuera de rango), no se pinta el rango.
  - En `ConfirmDialog`, mientras `onConfirm` está pendiente, Esc y el clic fuera tampoco cierran (se ignora `onOpenChange`).
  - A mirar: el aspecto en `/muestrario` (no lo he revisado a ojo en el navegador; solo que Vite compila los módulos).

- **8.3 — Pantalla de catálogo.** Creados `apps/web/src/features/books/search.ts`, `features/catalog/` (`search.ts`, `queries.ts`, `catalog-config.ts`, `catalog-name-form.ts`, `components/catalog-page.tsx`, `catalog-create-form.tsx`, `catalog-table.tsx`, `catalog-rename-row.tsx`, `catalog-routes.test.tsx`) y `routes/gestion/catalogo/autores.tsx`, `generos.tsx` y `sagas.tsx`. Modificados `routes/gestion/catalogo/route.tsx` (loader de contadores y layout con `Sidebar`), `catalogo/index.tsx` (redirect), `libros/index.tsx` (`validateSearch` + `stripSearchParams`), `routeTree.gen.ts` (plugin), `test/server.ts` (listados vacíos), `docs/rutas.md`, `docs/datos.md` y `apps/web/CLAUDE.md`. `diseno.md` ya quedó al día en la 8.2. Desviaciones:
  - **`page` con `.default(1).catch(1)`** en `catalogSearchSchema` y `bookSearchSchema` (acordado y actualizado aquí y en `rutas.md`): con solo `.catch(1)`, la entrada de `coerce` es `unknown` y `page` salía obligatorio en cada `<Link>` y `redirect` a esas rutas (rompía el tipado de los redirects existentes a `/gestion/libros`).
  - `config.bookSearch` devuelve `Pick<BookSearch, 'authorId' | 'genreId' | 'sagaId'>` (`BookSearch` es el tipo de entrada del esquema). Se añaden `catalogKinds` (orden del lateral) y el tipo `CatalogList` (`{ items, total }`). `catalog-name-form.ts` solo exporta tipos (`CatalogNameFormSchema`/`Input`/`Output`); el esquema de cada tipo está en `catalogConfig[kind].formSchema`.
  - Los contadores usan un `countQuery(kind)` local en `catalogo/route.tsx` (loader y `useSuspenseQueries` con las mismas opciones).
  - Los tests de permisos se escribieron después del código; comprobé que fallan por el motivo esperado forzando `canWrite = true` (el del invitado cae) y restaurando.
  - Cambio pedido después: el catálogo pagina de 12 en 12 (`CATALOG_PAGE_SIZE`; `toPageQuery` con `pageSize` opcional). Actualizados la especificación, `rutas.md` y `pagination.test.ts`.
  - Corregido después: el plugin del router (con Vite en marcha) vio `sagas.tsx` recién creado y vacío y escribió encima su plantilla («Hello "/gestion/catalogo/sagas"!»). Restaurado, y añadido a `catalog-routes.test.tsx` un test (fuera de la especificación) que abre las tres secciones y comprueba su título.
- A mirar en la revisión:
  - El contorno `primary` de la fila en edición va como `outline` en el `<tr>` (con `border-collapse`): comprobar a ojo en los navegadores.
  - `ConfirmDialog` siempre montado (título con `deleting?.name ?? ''`); tras borrar, la fila que lo abrió ya no existe y el foco cae al `body`. Al cerrar la fila de renombrar pasa lo mismo.
  - Tras borrar la única fila de una página > 1, durante la invalidación se ve un instante «Esta página está vacía.» antes de navegar a la anterior.
  - `toCatalogListQuery` deja `q: undefined` en el objeto (la clave de Query y el api-client lo ignoran).
  - El aviso de crear/renombrar usa el nombre que devuelve la API.
  - No he revisado la pantalla a ojo en el navegador (sí que Vite sirve los módulos).

- **Mejoras R1, R2 y R4 de la revisión.** Modificados `apps/web/src/components/search-box.tsx`, `features/catalog/components/catalog-table.tsx`, `features/catalog/catalog-routes.test.tsx` y `packages/api-client/src/client.test.ts`; creado `apps/web/src/components/search-box.test.tsx`.
  - **R1:** `SearchBox` guarda en estado el último `q` mandado (`setSent` en el temporizador, antes de `onSearch`) y el ajuste del render no toca el texto si el `value` nuevo es ese. `search-box.test.tsx` (temporizadores falsos, `fireEvent`): la espera de 300 ms, que el eco tardío no pisa lo escrito después (falla sin el arreglo) y que «quitar búsqueda» y un `value` de fuera sí cambian el texto.
  - **R2:** un `it.each` con las 12 funciones (método y ruta; `list` con `?limit=12&offset=0&q=…`) y un caso de id con `encodeURIComponent`.
  - **R4 (desviación):** el id de la fila cerrada lo guarda la tabla en un `useRef`, no la página en estado: no hace falta otro render, y quien abre y cierra la fila ya es la tabla. Se apunta al cerrar (`onClose` de `CatalogRenameRow`), el `ref` callback de «renombrar» enfoca el botón al montarse y un efecto sin dependencias lo olvida tras ese render (si la fila renombrada pasa a otra página, no roba el foco más tarde). Test añadido en `catalog-routes.test.tsx` (Esc → foco en «renombrar» de esa fila; falla sin el arreglo).
  - A mirar: el `ref` callback es una función nueva en cada render, así que React la vuelve a llamar en cada commit; solo enfoca mientras `returnFocusId` está apuntado (un commit).

- **Mejora R5 de la revisión.** Modificados `apps/web/src/components/search-box.tsx` y `search-box.test.tsx`. `sent` pasa a ser «lo pendiente» (`string | undefined | null`, empieza en `null`): al llegar el eco se vuelve a `null` sin tocar el texto, así que un `value` igual que llegue después cuenta como cambio de fuera. Test nuevo «mandar, eco, quitar búsqueda, volver al mismo `q`» (texto `zzz` y una sola llamada); falla sin el arreglo. Sin desviaciones. A mirar: si la navegación mandada nunca llega (p. ej., la cancela otra), `sent` queda pendiente y el primer `value` de fuera igual a él se toma por eco; es el caso que la propuesta de R5 acepta.

## Revisión

Resultado: lista para terminar (tercera vuelta: R5 aplicada y comprobada).

La especificación y los tests pedidos están completos. Comprobado lo que pedía mirar el registro: `ConfirmDialog` siempre montado no deja ver «¿borrar «»?» porque los diálogos no tienen animación de cierre; `q: undefined` en la query y el aviso con el nombre de la API están bien.

- [x] **R1 · recomendable · `apps/web/src/components/search-box.tsx:33`** (aceptada) — Se pierden letras si se escribe mientras la búsqueda anterior aún carga: se escribe «asi», a los 300 ms sale `onSearch('asi')` y empieza la navegación, que espera al loader. Si entretanto se escribe «m», al llegar `value = 'asi'` el ajuste del render lo ve distinto de «asim» y pisa el texto (y cancela la espera de «asim»). → Guardar en estado el último `q` enviado (`setSent(q)` dentro del callback del temporizador, antes de `onSearch`) y no tocar el texto cuando el `value` nuevo sea ese (es el eco de lo nuestro). «Quitar búsqueda» trae otro valor y sigue funcionando. Añadir `search-box.test.tsx` con temporizadores falsos: el eco tardío no pisa lo escrito después y un `value` externo sí lo cambia. `useSearch` solo cambia cuando termina el loader, así que el hueco dura lo que tarde la petición.
- [x] **R2 · recomendable · `packages/api-client/src/client.test.ts`** (aceptada) — Faltan los tests de método y ruta de `authors`, `genres` y `sagas` (lo pide el `CLAUDE.md` del paquete; la especificación decía lo contrario y el registro lo dejó para aquí). → Un `it.each` como el de `auth` con las 12 funciones (método y ruta; en `list`, también la URL con la query: `/authors?limit=12&offset=0&q=…`) y un caso de id con `encodeURIComponent`. El asistente de la fase 3 usará estos recursos, y es poco código.
- [x] **R3 · opcional · trivial · `docs/deuda.md`** (aceptada) — El parpadeo de «Esta página está vacía.» tras borrar la última fila de una página > 1 (`mutateAsync` espera a la invalidación y luego se navega). Arreglarlo bien obliga a separar borrar de invalidar en el hook, y no compensa. → Apuntarlo en `docs/deuda.md`.
- [x] **R4 · opcional · `apps/web/src/features/catalog/components/catalog-table.tsx`** (aceptada) — Al cerrar la fila de renombrar (guardar, cancelar o Esc), el foco cae al `body`, y con teclado se pierde el sitio. → Devolverlo al botón «renombrar» de esa fila (p. ej., la página guarda el id que se acaba de cerrar y la tabla enfoca ese botón al montarlo). Es lo mismo que hacen los diálogos (`diseno.md`). Tras borrar no hay fila a la que volver: se deja así.

Segunda vuelta: R2, R3 y R4 están bien (R4 con la desviación del `useRef`, que es más simple; el `ref` callback se ejecuta en el commit, antes del efecto que lo olvida). Typecheck, lint, Prettier y tests en verde (38 + 389 + 81). R1 arregla el eco, pero deja un caso nuevo:

- [x] **R5 · bloqueante · `apps/web/src/components/search-box.tsx:31`** (aceptada) — `sent` no se olvida nunca después de que llegue el eco, así que un cambio de fuera que traiga ese mismo `q` se toma por eco. Se busca «zzz» (sin resultados), se pulsa «quitar búsqueda» (enlace, entra en el historial) y luego «atrás»: la URL vuelve a `?q=zzz`, pero el campo se queda vacío y a los 300 ms sale `onSearch(undefined)`, que deshace la navegación (comprobado con un test temporal: texto `''` y llamadas `[['zzz'], [undefined]]`). Incumple «si `value` cambia desde fuera, el texto se actualiza». → Que `sent` sea «lo pendiente»: `string | undefined | null` (con `null`, nada pendiente); en el ajuste del render, si `value === sent` es el eco: `setSent(null)` sin tocar el texto; si no, como ahora. `setSent(q)` en el temporizador se queda igual. Añadir a `search-box.test.tsx` el caso «mandar, eco, quitar búsqueda, volver al mismo `q`» → el texto es ese `q` y no hay otra llamada. El eco solo cuenta una vez.

Tercera vuelta: R5 está bien. `sent` vale `null` cuando no hay nada pendiente, y `null` nunca coincide con un `value` (`string | undefined`). El eco se consume una sola vez, y el test nuevo falla con la versión anterior. El caso que señala el registro (una navegación que nunca llega deja `sent` pendiente) es el que aceptaba la propuesta. Typecheck, lint, Prettier y tests en verde (38 + 389 + 82). Sin mejoras nuevas.

## Cierre

- **Documentado:**
  - `apps/web/CLAUDE.md`: estructura (`features/catalog`, `features/books/search.ts`, `lib/pagination.ts`, `catalogo/`) y los listados vacíos del catálogo entre los handlers por defecto de los tests.
  - `apps/web/docs/rutas.md`: árbol de `catalogo/` (layout con contadores), `page` con `.default(1).catch(1)`, `toPageQuery` y `CATALOG_PAGE_SIZE` en «De la URL a la consulta», y crear las rutas ya con contenido (el plugin rellena las vacías).
  - `apps/web/docs/datos.md`: la excepción de nombres genéricos del catálogo, la normalización a `{ items, total }` y los recuentos con `limit: 1`.
  - `apps/web/docs/diseno.md`: `Pagination` con enlaces y extremos como texto; el catálogo conserva las acciones en el móvil.
  - «Notas» de `fase-2-plan.md`: qué reutilizan la 9 (`bookSearchSchema`, `toPageQuery`, componentes de listado, `catalog-page.tsx` como referencia) y la 11 (`catalogQueries.list`).
- **Deuda** (`docs/deuda.md`): el parpadeo de «Esta página está vacía.» al borrar la última fila de una página > 1, y que la API no da el recuento de libros por autor, género o saga.
- **Pendiente para otras tareas:** la 9 pinta el listado de libros filtrado (la URL ya llega bien desde el catálogo). No se revisó la pantalla a ojo en el navegador (contorno de la fila en edición, aspecto en `/muestrario`).
