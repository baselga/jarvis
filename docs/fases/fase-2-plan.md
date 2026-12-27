# Fase 2 — Web de gestión: plan

`apps/web` con login y la sección `/gestion` sobre la API de la fase 1: biblioteca completa, usuarios (admin) y mi cuenta. La API no se toca; lo que la web eche en falta se apunta en `docs/deuda.md`. Contrato que usa la web: `docs/api-contrato.md`; permisos: `docs/dominio.md`.

**Guía de diseño:** canvas [«Jarvis — vistas de la fase 2»](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D), con las 11 vistas de la fase (login, libros, ficha, formulario, diálogos y avisos, catálogo, lecturas, cuenta, usuarios y dos de móvil). Sale de la propuesta A del canvas «Jarvis — propuestas de web estilo consola». Desde la tarea 2, `apps/web/docs/diseno.md` manda sobre el canvas (las diferencias están anotadas allí); los textos en gris que explican comportamiento son notas de diseño, no textos de la interfaz.

Cinco bloques: **2a** arquitectura y diseño (documentación), **2b** base (cliente, app, tema, sesión), **2c** biblioteca, **2d** usuarios y cuenta, **2e** atajos de teclado (opcional).

## Decisiones

- **Alcance de `/gestion`:** login/logout; libros (listado con búsqueda, filtros y paginación, ficha, alta/edición/borrado); catálogo (autores, géneros y sagas); préstamos (prestar, devolver, corregir, borrar); lecturas (mías y de toda la casa); usuarios (solo admin); mi cuenta (nombre y contraseña). Es el «terminada cuando…» del `PLAN.md`.
- **Arquitectura documentada antes de programar** (tareas 1 y 2): las tareas de código siguen lo que fijan `docs/web.md`, `apps/web/CLAUDE.md` y `apps/web/docs/diseno.md`, y los actualizan si algo cambia.
- **El invitado entra y ve todo en modo lectura.** La web oculta lo que su rol no puede hacer; quien decide sigue siendo la API (403).
- **Mismo origen con proxy:** el navegador solo habla con la web; `/api/*` se reenvía a la API quitando el prefijo (proxy de Vite en desarrollo, Caddy en la fase 4). Sin CORS y con la cookie `SameSite=Lax` funcionando sin más; desarrollo y producción tienen la misma forma.
- **`packages/api-client`:** `fetch` fino tipado con `@jarvis/schemas`, con cookie (web) o `Bearer` (asistente, fase 3), y los errores convertidos en `ApiError` con `statusCode`. Se crea ya porque el asistente lo reutilizará. No se genera desde OpenAPI: sería una segunda fuente de verdad.
- **Cada estado en su sitio, sin librería de estado global (Zustand, Redux):** datos del servidor y sesión (`/auth/me`) en TanStack Query; filtros, página y recurso abierto en la URL; formularios en react-hook-form; lo local de la interfaz en `useState`; avisos en Sonner. Copiar datos del servidor a un store crearía dos fuentes de verdad. Se añadirá una librería solo si aparece estado del cliente compartido entre partes lejanas que no encaje en lo anterior (candidatos: chat en la fase 3, voz en la 6). La tarea 1 lo documenta.
- **TanStack Router** (rutas por ficheros) con **search params validados con Zod**: filtros y página viven en la URL (se comparten, recargan y vuelven atrás).
- **Tailwind v4 + shadcn/ui** con el tema del canvas: tokens de color en `@theme`, `--radius: 0`, JetBrains Mono para todo y VT323 para títulos, servidas con `@fontsource` (sin depender de Google Fonts). shadcn aporta lo difícil (diálogos, menús, combobox, avisos con foco y ARIA); maquetación (`AppShell`, `TopNav`, `StatusBar`, `Sidebar`, `Panel`…) es propia. **Solo tema oscuro.**
- **react-hook-form + `zodResolver`** con esquemas de formulario derivados de los de `@jarvis/schemas` (`.pick`/`.extend` + `"" → null`), no escritos a mano. El formulario trabaja con `z.input` y envía `z.output`. Mensajes de Zod en español con `z.config(z.locales.es())`. Los `400`/`409` de la API se muestran con su `message`.
- **Combobox con búsqueda en el servidor y crear en línea** para autores, géneros (varios) y saga (una) en el formulario de libro.
- **Navegación:** `libros · catálogo · lecturas · usuarios` (usuarios solo admin) y el menú de sesión (mi cuenta, salir; el invitado solo ve salir). Autores, géneros y sagas van juntos en «catálogo», con una pantalla genérica y **renombrado en la propia fila**.
- **Lecturas:** «mías» y «toda la casa» (`/readings` con y sin `userId`). El invitado entra directo en «toda la casa». Se registran desde la ficha del libro.
- **El diseño se adapta al modelo, no al revés:**
  - La columna «estado» del listado muestra «prestado a X» / disponible (`activeLoan`). Tu estado de lectura (leyendo/leído) va en la ficha y en lecturas: el listado no trae lecturas.
  - Sin «añadido por» ni «pendiente»; los filtros del lateral son los que la API soporta (prestados, autor, género, saga).
  - Login con email y contraseña, sin selector de usuarios (listar cuentas sin sesión revelaría cuáles existen) ni «recordarme» (la sesión ya dura 30 días).
- **Fuera hasta la fase 3:** chat, dock `JarvisInput`, consejo de Lavi, indicador «en línea». Lavi sí aparece en el login.
- **Móvil:** listados con la tabla deslizable y los filtros del lateral desplegables; en la ficha, las tablas pasan a lista.
- **La `StatusBar` muestra el modo** («-- LIBROS --»), «solo lectura» (invitado) y «usuario · rol»; no anuncia atajos hasta que existan (tarea 17): no anunciar atajos que no funcionan.
- **Servicio `web` en Docker Compose** con el servidor de Vite (destino `dev`), como la API. La imagen de producción (estáticos servidos por Caddy) llega en la fase 4.

## Tareas

### 2a — Arquitectura y diseño (sin código)

1. [x] **Arquitectura de la web:** `docs/web.md` (para el usuario, como `docs/backend.md`: las piezas y cómo encajan web, `api-client`, `schemas` y API; el viaje de un clic hasta la API y de vuelta; por qué cada decisión) y `apps/web/CLAUDE.md` (convenciones para programar). Fija: estructura de carpetas, dónde vive cada tipo de estado (tabla «cada estado en su sitio»), dónde viven rutas, consultas y mutaciones (claves de TanStack Query, invalidación), la sesión (`/auth/me` en el contexto del router), el manejo de errores (`401` → login, `400`/`409` → formulario o aviso, `503`), los permisos en la interfaz, los esquemas de formulario y los nombres. Actualiza «Estructura» del `CLAUDE.md` raíz.
2. [x] **Guía de diseño:** `apps/web/docs/diseno.md` a partir del canvas: tokens (colores con nombre, tipografía, espaciado, alto mínimo 44 px, sin esquinas redondeadas), inventario de componentes con su origen (shadcn retocado o propio) y variantes, y patrones (diálogos y confirmaciones, avisos por código de error, errores en formularios, estado vacío, solo lectura, móvil). Enlaza el canvas y cada vista con su tarea.

### 2b — Base

3. [x] **`packages/api-client` (núcleo):** `createApiClient({ baseUrl, token? })`, función de petición común (JSON, `credentials: 'include'` o `Authorization: Bearer`, cuerpo vacío en `204`), query string sin `undefined` ni texto vacío, `ApiError` con `statusCode`/`message`, y las funciones de `auth`. Pasos de «Añadir una app o paquete» del `CLAUDE.md` raíz. Las tareas siguientes añaden las funciones de cada recurso según las necesitan.
4. [x] **Esqueleto de `apps/web`:** Vite + React + TypeScript, TanStack Router y Query, Tailwind v4, proxy `/api` (destino por variable: `http://api:3000` en Docker), servicio `web` en Compose, ESLint con reglas de hooks, Vitest + Testing Library y `README.md` de la app, siguiendo la estructura de la tarea 1. Una página vacía que muestre el `/health` de la API a través del proxy.
5. [x] **Tema y componentes base:** tokens y fuentes según `diseno.md`, `shadcn init` con el tema (Button con las variantes del diseño, Input, Label, NativeSelect, Textarea, Checkbox, Dialog, AlertDialog, DropdownMenu, Sonner), `Panel`, `PageHeader`, `LaviSprite`, y Zod en español.
6. [x] **Login y sesión:** `/login` (`AuthLayout` con Lavi), `GET /auth/me` como fuente de la sesión, rutas de `/gestion` protegidas (sin sesión → login, y vuelta a donde ibas), cualquier `401` → login, logout.
7. [x] **`AppShell` y permisos en la interfaz:** `TopNav` con las secciones según el rol, menú de sesión, `StatusBar` con el modo, `Sidebar`; helper de permisos por rol (espejo de la tabla de `dominio.md`) para ocultar acciones.

### 2c — Biblioteca

8. [x] **Catálogo (autores, géneros y sagas):** una pantalla genérica configurada para las tres: listado con búsqueda y paginación en la URL, crear, renombrar en la fila y borrar (confirmación; `409` si tiene libros). Pulsar un nombre abre libros filtrados por él.
9. [x] **Listado de libros:** tabla con título, autores, saga y estado de préstamo; búsqueda `q`, filtros (autor, género, saga, prestado) y paginación como search params; filtros en el lateral (desplegables en móvil); vacío y error.
10. [ ] **Ficha de libro:** datos y relaciones, préstamo activo e historial, mi lectura y lecturas de la casa, borrar el libro (confirmación: borra préstamos y lecturas). En móvil, tablas como lista.
11. [ ] **Combobox con crear en línea:** componente reutilizable (uno o varios, búsqueda con espera entre teclas, opción _Crear «X»_ que hace el `POST` y lo selecciona), probado primero en un sitio sencillo.
12. [ ] **Formulario de libro (alta y edición):** esquema de formulario derivado de `CreateBookRequestSchema`/`UpdateBookRequestSchema`, combobox de autores, géneros y saga, orden en la saga solo con saga, `PATCH` solo con lo cambiado, errores de la API en el formulario.
13. [ ] **Préstamos:** desde la ficha, prestar (a quién y fecha, por defecto hoy), devolver, corregir (también deshacer una devolución) y borrar.
14. [ ] **Lecturas:** desde la ficha, registrar, editar y borrar las mías (fechas, valoración 1–5, nota); sección lecturas con «mías» y «toda la casa».

### 2d — Usuarios y cuenta

15. [ ] **Mi cuenta:** cambiar el nombre y la contraseña (actual incorrecta → `400` en el formulario, no al login). No aparece para el invitado.
16. [ ] **Usuarios (admin):** listado, alta, edición (nombre, email, rol, activo), resetear contraseña.

### 2e — Opcional

17. [ ] **Atajos de teclado:** `/` buscar, `n` nuevo, `alt+N` secciones (y lo que decida el spec), sin interferir al escribir en un campo; la `StatusBar` los muestra.

## Tests

- **Tareas 1 y 2:** sin tests (documentación). Revisión: que lo documentado cubra lo que necesitan las tareas 3–16.
- **`packages/api-client` (tarea 3), Vitest con `fetch` simulado:** query string (omite `undefined` y `q` vacío), cookie frente a `Bearer`, `ApiError` con `statusCode` y `message`, `204` sin cuerpo.
- **`apps/web`, Vitest + Testing Library, solo lo que importa:**
  - Tarea 6: sin sesión, `/gestion` manda al login; un `401` en cualquier petición manda al login.
  - Tarea 7: el helper de permisos y que un invitado no ve las acciones de escritura (ni un adulto la sección de usuarios).
- El resto, sin tests: los permisos de verdad ya están probados en la API. El spec de cada tarea puede añadir alguno si encuentra lógica pura que lo merezca (p. ej. la conversión `"" → null` del formulario de libro).
- Sin e2e (Playwright) en esta fase: apuntado como mejora en `docs/deuda.md`.

## Terminada cuando

- La arquitectura de la web está documentada (`docs/web.md`, `apps/web/CLAUDE.md`, `apps/web/docs/diseno.md`) y refleja lo construido.
- Con `docker compose up -d`, la web está en `http://localhost:5173` y habla con la API por el proxy.
- Puedo iniciar sesión y gestionar libros, catálogo, préstamos, lecturas, mi cuenta y (como admin) los usuarios, con el aspecto del canvas.
- Un invitado ve la biblioteca sin ninguna acción de escritura; un adulto no ve la sección de usuarios.
- Una sesión cerrada desde fuera (logout en otra pestaña, reset del admin) devuelve al login.
- Se usa bien desde el móvil.
- `pnpm format:check`, `pnpm -r typecheck`, `pnpm -r lint` y `pnpm -r test` pasan.

## Notas

- La deuda técnica y las mejoras pendientes se apuntan en `docs/deuda.md`, no aquí.
- Los nombres que fijan las guías de `apps/web/docs/` (`api.<recurso>.list/get/create/update/delete`, `<recurso>Queries`, `use<Verbo><Recurso>`, claves `['<recurso>', …]`) se siguen en las tareas 3–16; si una tarea cambia alguno, actualiza la guía y `docs/web.md`.
- Decidido en la tarea 3 (ver «Cliente de la API» en `apps/web/docs/datos.md`): los listados reciben el tipo de salida (`BookListQuery`, `limit`/`offset` obligatorios) y los endpoints anidados van en el recurso hijo (`api.loans.create(bookId, body)` para `POST /books/:id/loans`).
- En qué tarea llega cada componente y en qué archivo lo fija el inventario de `apps/web/docs/diseno.md` (p. ej. `Table`, `SearchBox`, `Pagination`, `EmptyState` y `ConfirmDialog` en la 8; `RouteError` en la 6).
- `.prettierignore` excluye `*.md`: las tablas de las guías se formatean con `prettier --write --ignore-path /dev/null <archivo>`.
- Tareas 14, 15 y 16: sustituir su página provisional (`lecturas.tsx`; `cuenta.tsx`; `usuarios.tsx`). El modo de la `StatusBar` ya está en el `staticData.mode` de la ruta de cada sección; el `<main>` lo pone el layout de `/gestion`, las páginas pintan un `div` con su relleno.
- Tarea 16: los nombres de los roles en la interfaz salen de `roleLabels` (`lib/permissions.ts`).
- `shadcn add` (`Popover` + `Command`, 11): seguir «Añadir un componente de shadcn» de `diseno.md` (el estilo de `components.json` mete dependencias y clases que hay que quitar).
- Listado con filtros de referencia: `features/books` (`book-filters.ts` con una tabla compartida por el lateral y los chips, `BookFilters`, `BookActiveFilters`, opciones en el loader). Para enlaces en estados vacíos, `EmptyStateLink`.
- Tareas 10 y 12: la 9 deja provisionales `libros/$bookId/index.tsx` (ficha, 10), `libros/nuevo.tsx` y `libros/$bookId/editar.tsx` (alta y edición, 12), sin loader ni guarda: hay que sustituir su contenido (y la 12 pone la guarda por rol). Los enlaces del listado ya apuntan a ellas. `bookQueries` (`features/books/queries.ts`) solo tiene `all` y `list`; `api.books` solo `list`. `FilterChip` (`components/filter-chip.tsx`) ya existe para la combobox de la 11.
- Tarea 11: la combobox reutiliza `catalogQueries.list(kind, query)` (`features/catalog/queries.ts`), que ya devuelve `{ items, total }` para los tres tipos.
- Tarea 10: el contexto de `PageHeader` va a 12 px `muted-foreground`; en la ficha del canvas está a 14 px con el autor en `foreground`. Lo decide esa tarea.
