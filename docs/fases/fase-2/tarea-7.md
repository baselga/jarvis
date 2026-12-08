# Tarea 7 — `AppShell` y permisos en la interfaz

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

`/gestion` deja el layout provisional de la tarea 6 y pasa a tener su marco definitivo: `TopNav` (marca, pestañas según el rol y menú de sesión), contenido y `StatusBar` (modo, «solo lectura», «usuario · rol»), más el `Sidebar` listo para las tareas 8 y 9. Aparece `can(role, action)`, espejo de la tabla de permisos de `docs/dominio.md`, con el que la interfaz oculta lo que el rol no puede hacer, y las rutas de catálogo, lecturas, usuarios y cuenta, provisionales, con sus guardas por rol.

## Decisiones

- **Rutas provisionales para todas las pestañas** (`catalogo`, `lecturas`, `usuarios`, `cuenta`) con «llega en la tarea N», como `libros` hoy — los `<Link>` son tipados y no compilan sin la ruta; así las guardas por rol se prueban ya. Cada tarea sustituye su página.
- **El modo de la `StatusBar` sale del `staticData` de la ruta** (`staticData: { mode: 'libros' }`), y se usa el de la coincidencia más profunda que lo tenga — declarativo y junto a la ruta; las hijas (ficha, nuevo, editar) heredan el de su sección sin repetirlo.
- **`AppShell`, `TopNav` y `StatusBar` son presentacionales:** reciben el usuario y el logout por props; quien lee `useSession`, `useLogout` y el modo es el layout de `gestion/route.tsx` — `components/layout` no depende de `features/session`, y el muestrario los enseña con cualquier rol sin sesión.
- **Acciones de `can`: las cuatro que ya fija `apps/web/CLAUDE.md`** (`library:write`, `readings:write-own`, `account:edit`, `users:manage`) — cubren todas las filas de la tabla de `dominio.md` que distinguen roles («editar o borrar lecturas de otro» no lo puede nadie: no es acción, simplemente no se pinta).
- **«solo lectura» = `!can(role, 'library:write')`**, no `role === 'guest'` — la interfaz pregunta por permisos, nunca por roles, en todos los sitios.
- **El `<main>` lo pone el layout de `/gestion`**, no cada página — las páginas pintan un `div` con su relleno (lo necesitan así las que llevan `Sidebar`, que va pegado al borde).

## Especificación

Guías que aplican: `apps/web/docs/rutas.md` (guardas por rol, árbol), `apps/web/docs/diseno.md` (`AppShell`, `TopNav`, `StatusBar`, `Sidebar`, «Solo lectura», «Móvil», «Accesibilidad», «Textos») y, para el logout, la sección «Login y logout» de `rutas.md`.

### `src/lib/permissions.ts`

```ts
export type Action = 'library:write' | 'readings:write-own' | 'account:edit' | 'users:manage';
export function can(role: Role, action: Action): boolean;
export const roleLabels: Record<Role, string>; // admin → 'admin', adult → 'adulto', guest → 'invitado'
```

- Implementación como tabla `Record<Action, readonly Role[]>` (una línea por acción, legible al lado de la de `dominio.md`), con un comentario que la enlace:
  - `library:write` → admin, adult (libros, autores, géneros, sagas y préstamos).
  - `readings:write-own` → admin, adult.
  - `account:edit` → admin, adult (nombre y contraseña propios).
  - `users:manage` → admin.
- `Role` sale de `@jarvis/schemas`. `roleLabels` vive aquí porque es la otra cara de los roles en la interfaz (la `StatusBar` ahora y el formulario de usuarios en la 16).

### Rutas

- **Tipo del `staticData`** en `src/router.tsx`, junto al `Register`:
  ```ts
  declare module '@tanstack/react-router' {
    interface StaticDataRouteOption {
      mode?: string;
    }
  }
  ```
- **Archivos** (todas las páginas provisionales: `PageHeader` con el título y un `<p className="text-muted-foreground">llega en la tarea N</p>`, dentro del `div` con el relleno de página):
  | archivo                                                                           | `staticData.mode` | `beforeLoad`                                                              | título             |
  | --------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------- | ------------------ |
  | `gestion/libros/route.tsx` (nuevo, sin `component`: pinta `<Outlet>` por defecto) | `libros`          | —                                                                         | —                  |
  | `gestion/libros/index.tsx` (cambia `<main>` por `div`)                            | —                 | —                                                                         | `~/libros` (9)     |
  | `gestion/catalogo/route.tsx` (nuevo, sin `component`)                             | `catálogo`        | —                                                                         | —                  |
  | `gestion/catalogo/index.tsx` (la 8 lo cambia por el redirect a autores)           | —                 | —                                                                         | `~/catalogo` (8)   |
  | `gestion/lecturas.tsx`                                                            | `lecturas`        | —                                                                         | `~/lecturas` (14)  |
  | `gestion/usuarios.tsx`                                                            | `usuarios`        | `can(context.user.role, 'users:manage')` o `redirect` a `/gestion/libros` | `~/usuarios` (16)  |
  | `gestion/cuenta.tsx`                                                              | `mi cuenta`       | `can(context.user.role, 'account:edit')` o `redirect` a `/gestion/libros` | `~/mi-cuenta` (15) |
- La guarda por rol, como dice «Rutas por rol» de `rutas.md`: `if (!can(...)) throw redirect({ to: '/gestion/libros' })`.
- El orden de propiedades de `createFileRoute` lo marca el lint del router (`staticData` antes de `beforeLoad`, etc.).

### Layout de `/gestion` (`routes/gestion/route.tsx`)

`GestionLayout` sustituye al provisional:

```tsx
const user = useSession();
const logout = useLogout();
const mode = useMatches({
  select: (matches) => matches.findLast((m) => m.staticData.mode)?.staticData.mode,
});
return (
  <AppShell user={user} mode={mode} onLogout={() => logout.mutate()} loggingOut={logout.isPending}>
    <Outlet />
  </AppShell>
);
```

(Forma orientativa; los nombres de props pueden ajustarse.) La guarda de sesión del `beforeLoad` no cambia.

### Componentes (`src/components/layout/`)

- **`AppShell`** (`app-shell.tsx`): `div` `min-h-dvh` en columna: `TopNav`, `<main>` que crece (`grow`, columna) con `children`, `StatusBar` con `mode` y `user`.
- **`TopNav`** (`top-nav.tsx`), según `diseno.md`:
  - Barra `primary`, texto `primary-foreground`. Marca «[jarvis]» en 700 (texto, no enlace).
  - `<nav aria-label="Secciones">` con las pestañas: una lista `[{ to, label, action? }]` (`libros`, `catálogo`, `lecturas`, `usuarios` con `action: 'users:manage'`), filtrada con `can`, numerada por posición entre las visibles (`1:libros` … `4:usuarios`). Cada una es un `<Link>`; la actual (coincidencia no exacta: `/gestion/libros/…` activa «libros») lleva «*» al final, fondo `primary-foreground`, texto `strong` en 700. `aria-current="page"` lo pone el `Link` del router solo al estar activo; no se añade a mano.
  - A la derecha, `DropdownMenu` con disparador `Button` «sesión: {nombre} ▾» con borde `primary-foreground` (en el móvil, «{nombre} ▾»; `aria-label` no hace falta porque el nombre visible ya lo identifica). Opciones: «mi cuenta» (`DropdownMenuItem asChild` con `<Link to="/gestion/cuenta">`, solo si `can(role, 'account:edit')`) y «salir» (llama a `onLogout`; deshabilitada y «saliendo…» con `loggingOut`).
  - Móvil (`< md`): dos filas; arriba marca y menú, debajo, separadas por un borde `nav-divider`, las pestañas con desplazamiento horizontal (`overflow-x-auto`, `whitespace-nowrap`).
  - Todo lo pulsable, 44 px de alto.
- **`StatusBar`** (`status-bar.tsx`): props `{ mode?: string; user?: Pick<AuthUser, 'name' | 'role'> }`.
  - Izquierda: «-- {MODO} --» en `strong` 700 (si hay `mode`) y, si hay `user` y `!can(user.role, 'library:write')`, «solo lectura».
  - Derecha: «{nombre} · {roleLabels[rol]}».
  - En el móvil solo el modo (lo demás `hidden md:…`).
  - `AuthLayout` la sigue usando solo con `mode="login"`, sin cambios.
- **`Sidebar`** (`sidebar.tsx`), sin uso en las rutas hasta las tareas 8 y 9:
  - `Sidebar({ label, path, children })`: `<aside aria-label={label}>` de 260 px (`md:w-65`), borde derecho, relleno 20 px; arriba la ruta en 12 px `muted-foreground` («~/libros · filtros»). En el móvil pasa arriba, a todo el ancho, con borde inferior en vez del derecho.
  - `SidebarNav({ label, children })`: `<nav aria-label>` con los enlaces en columna (en el móvil, en fila con desplazamiento horizontal).
  - `SidebarLink`: enlace de 44 px con texto a la izquierda y contador opcional (`count`) a la derecha; el activo con relleno `primary`, texto `primary-foreground` y «▸» delante. Hecho con `createLink` del router para que conserve `to`/`params`/`search` tipados (concepto nuevo, ver abajo).

### Muestrario

Secciones nuevas o ampliadas en `features/showcase/components/showcase-page.tsx`: `TopNav` con un admin y con un invitado (sin logout real: `onLogout` vacío), `StatusBar` con modo solo, con adulto y con invitado, y `Sidebar` con un `SidebarNav` de ejemplo (autores 42, géneros 12, sagas 7, con enlaces a rutas existentes).

### Documentación

- `apps/web/CLAUDE.md`: estructura (`permissions.ts` con `roleLabels`; rutas nuevas; `AppShell`/`TopNav`/`StatusBar` presentacionales), línea «Permisos en la interfaz» (acciones definitivas, «se pregunta por permisos, no por roles») y la regla de tests de rutas (también valen junto a un componente de layout, fuera de `src/routes/`).
- `apps/web/docs/rutas.md`: el árbol con `libros/route.tsx` y `catalogo/route.tsx`, y una sección corta «Modo de la `StatusBar`» (`staticData.mode` en la ruta de la sección; gana la coincidencia más profunda).
- `apps/web/docs/diseno.md`: filas de `StatusBar` (ya completa) y `Sidebar` (`Sidebar`/`SidebarNav`/`SidebarLink`) si cambian respecto a lo escrito.
- `docs/web.md`, solo si algo de lo anterior contradice lo que cuenta.

## Archivos

- `apps/web/src/lib/permissions.ts` — crear: `Action`, `can`, `roleLabels`.
- `apps/web/src/lib/permissions.test.ts` — crear: tabla completa.
- `apps/web/src/router.tsx` — modificar: tipo de `staticData`.
- `apps/web/src/routes/gestion/route.tsx` — modificar: `GestionLayout` con `AppShell` y el modo.
- `apps/web/src/routes/gestion/libros/route.tsx` — crear: `staticData`.
- `apps/web/src/routes/gestion/libros/index.tsx` — modificar: `div` en vez de `<main>`.
- `apps/web/src/routes/gestion/catalogo/route.tsx`, `catalogo/index.tsx`, `lecturas.tsx`, `usuarios.tsx`, `cuenta.tsx` — crear: provisionales (y guardas).
- `apps/web/src/routeTree.gen.ts` — regenerado por el plugin.
- `apps/web/src/components/layout/app-shell.tsx`, `top-nav.tsx`, `sidebar.tsx` — crear.
- `apps/web/src/components/layout/status-bar.tsx` — modificar: `user`, «solo lectura», rol traducido.
- `apps/web/src/components/layout/app-shell.test.tsx` — crear: tests del marco y las guardas.
- `apps/web/src/features/session/session-routes.test.tsx` — modificar: «Luis · adulto» y «salir» dentro del menú.
- `apps/web/src/features/showcase/components/showcase-page.tsx` — modificar: secciones nuevas.
- `apps/web/CLAUDE.md`, `apps/web/docs/rutas.md`, `apps/web/docs/diseno.md` — modificar (ver «Documentación»).

## Subtareas

- [x] **7.1 — Permisos y rutas:** `permissions.ts` (+ test), tipo de `staticData`, rutas `libros/route.tsx`, `catalogo/*`, `lecturas`, `usuarios`, `cuenta` provisionales con su `staticData` y sus guardas, `<main>` al layout provisional (y `div` en `libros/index.tsx`). Docs de `rutas.md` y la línea de permisos de `CLAUDE.md`. Tests: tabla de `can`; adulto en `/gestion/usuarios` → `/gestion/libros`; invitado en `/gestion/cuenta` → `/gestion/libros`; admin entra en `/gestion/usuarios`.
- [x] **7.2 — Marco:** `StatusBar` completa, `TopNav`, `AppShell`, `Sidebar` y `GestionLayout` con el modo; muestrario; actualizar `session-routes.test.tsx`; resto de docs. Tests: los del marco (abajo).

## Tests

Obligatorios por el plan (permisos en la interfaz), salvo lo marcado:

- [x] `can`: para cada rol y cada acción, el resultado de la tabla (`it.each`, 12 casos): admin todo; adulto todo menos `users:manage`; invitado nada.
- [x] adulto abre `/gestion/usuarios` → acaba en `/gestion/libros`.
- [x] invitado abre `/gestion/cuenta` → acaba en `/gestion/libros`.
- [x] admin abre `/gestion/usuarios` → ve `~/usuarios`.
- [x] admin ve la pestaña «4:usuarios»; adulto e invitado no la ven.
- [x] invitado: el menú de sesión solo tiene «salir» (sin «mi cuenta») y la `StatusBar` dice «solo lectura»; adulto: menú con «mi cuenta» y «salir», sin «solo lectura».
- [x] en `/gestion/libros`, la pestaña «1:libros*» tiene `aria-current="page"` y la `StatusBar` dice «-- LIBROS --»; en `/gestion/catalogo`, «-- CATÁLOGO --» (no obligatorio: modo y pestaña activa).
- [x] «salir» desde el menú cierra la sesión y lleva a `/login` (actualiza el test existente de la tarea 6).
- [x] la `StatusBar` muestra «Luis · adulto» (actualiza los tests existentes que esperan «Luis · adult»).

## Conceptos nuevos

- **`staticData` de una ruta:** datos fijos que se declaran en la definición de la ruta (no dependen de params ni de carga) y que cualquier componente lee de las coincidencias activas con `useMatches`. Se tipa ampliando la interfaz `StaticDataRouteOption` del router (_module augmentation_), igual que `Register`.
- **`createLink`:** convierte un componente propio en un `Link` del router con `to`/`params`/`search` tipados y estado activo, en vez de envolver `Link` a mano y perder los tipos.
- **Permisos en la interfaz como espejo:** `can(role, action)` replica la tabla de la API solo para decidir qué se pinta; si se desincroniza, el peor caso es un botón que da `403`, nunca un acceso indebido.

## Fuera de alcance

- Filtros del lateral de libros y su botón «filtros (n) ▾» en el móvil — tarea 9.
- Navegación de subsecciones de catálogo y lecturas con contadores reales — tareas 8 y 14 (aquí solo el componente).
- Atajos `alt+N` para las pestañas y su anuncio en la `StatusBar` — tarea 17.
- Páginas de verdad de catálogo, lecturas, cuenta y usuarios — tareas 8, 14, 15 y 16.

## Registro de implementación

### 7.1 — Permisos y rutas

- **Archivos:** creados `src/lib/permissions.ts` (+ `.test.ts`), `src/components/layout/app-shell.test.tsx` (de momento solo las guardas; la 7.2 añade los del marco), `routes/gestion/libros/route.tsx`, `catalogo/route.tsx`, `catalogo/index.tsx`, `lecturas.tsx`, `usuarios.tsx`, `cuenta.tsx`; modificados `router.tsx` (`StaticDataRouteOption`), `routes/gestion/route.tsx` (`<main className="flex grow flex-col">` alrededor del `<Outlet>` en el layout provisional), `libros/index.tsx` (`div`), `routeTree.gen.ts` (plugin), `apps/web/CLAUDE.md` (permisos, estructura, `permissions.ts`, regla de tests de rutas) y `apps/web/docs/rutas.md` (árbol, `<main>` en el layout, «Modo de la `StatusBar`», acciones de las guardas).
- **Adelantado de la 7.2:** la regla de tests de rutas de `CLAUDE.md` («también junto a un componente de layout»), porque el test de guardas ya vive en `components/layout/`.
- **A mirar:** las guardas usan `context.user` del `beforeLoad` padre (foto al navegar), como dice `rutas.md`; las páginas provisionales no leen la sesión.

### 7.2 — Marco

- **Archivos:** creados `components/layout/app-shell.tsx`, `top-nav.tsx`, `sidebar.tsx`; modificados `status-bar.tsx` (`user`, «solo lectura», `roleLabels`; `mode` opcional), `routes/gestion/route.tsx` (`GestionLayout` con `AppShell` y el modo por `useMatches`), `components/layout/app-shell.test.tsx` (tests del marco), `features/session/session-routes.test.tsx` («Luis · adulto»; «salir» abriendo antes el menú), `features/showcase/components/showcase-page.tsx` (secciones `TopNav`, `StatusBar` ampliada y `Sidebar`), `apps/web/CLAUDE.md` (componentes presentacionales) y `apps/web/docs/diseno.md` (filas de `AppShell`, `TopNav`, `StatusBar` y `Sidebar`; «Solo lectura»). `docs/web.md` no menciona estas piezas: sin cambios.
- **Fuera de la especificación (pequeño):**
  - **Contorno de foco en el `TopNav` y el `Sidebar`:** el de la capa base es `primary`, invisible sobre la barra `primary` y sobre el enlace activo del lateral. En el `TopNav` va en `primary-foreground` (en `primary` sobre la pestaña actual) y, en pestañas y enlaces del lateral, por dentro (`-outline-offset-2`), porque el `overflow-x-auto` recorta el de fuera. Lo pide «Foco visible siempre» de `diseno.md`; queda anotado en su fila del `TopNav`.
  - **Estilo de la pestaña actual con `data-[status=active]:`** (atributo que pone el router) en vez de `activeProps`: el `Link` concatena `className` y `activeProps.className` sin `tailwind-merge` y los dos colores de contorno chocarían; con el atributo, el selector del activo pesa más.
  - **«salir» no cierra el menú** (`event.preventDefault()` en `onSelect`), para que se vea «saliendo…» deshabilitado; si el logout falla, el menú sigue abierto con el aviso global.
  - **Test extra:** «mi cuenta» del menú lleva a `/gestion/cuenta` con «-- MI CUENTA --».
  - **`SidebarLink` pinta el `li`** además del enlace, para que `SidebarNav` reciba los enlaces sin envolverlos.
- **A mirar:** el nombre accesible de la pestaña actual incluye el «*» («1:libros*», como en la especificación); el muestrario enseña el enlace activo del lateral apuntando «autores» a `/muestrario`.

### Mejoras de la revisión

- **R1:** el «*» de la pestaña actual va en un `<span aria-hidden="true">` (nombre accesible «1:libros»; la actual se anuncia con `aria-current`). Archivos: `components/layout/top-nav.tsx`, `components/layout/app-shell.test.tsx` (buscan «1:libros» y «2:catálogo» + `aria-current`) y `apps/web/docs/diseno.md` (fila del `TopNav`). Sin desviaciones.

## Revisión

Resultado: lista para terminar (segunda vuelta: R1 aplicada y comprobada; sin mejoras nuevas)

Especificación, tests obligatorios y docs cumplidos; typecheck, lint, formato y tests de la web (66) en verde. Lo que se salió de la especificación (contorno de foco, `data-[status=active]`, «salir» sin cerrar el menú, `li` en `SidebarLink`) está justificado y documentado.

Segunda vuelta: el «*» va en un `<span aria-hidden="true">`, los tests buscan «1:libros» y «2:catálogo» con `aria-current` (fallarían si el «*» volviera al nombre accesible) y la fila del `TopNav` de `diseno.md` lo recoge. Formato, typecheck, lint y tests (api 389, api-client 25, web 66) en verde.

- [x] **R1 · opcional · `apps/web/src/components/layout/top-nav.tsx:53`** (aceptada) — el «*» de la pestaña actual forma parte del nombre accesible («1:libros*»), así que el lector de pantalla lee «1:libros asterisco, página actual» → pintar el «*» en un `<span aria-hidden="true">` (como el «▸» del `SidebarLink`) y buscar las pestañas en los tests por «1:libros» + `aria-current`. `aria-current` ya anuncia la actual; el asterisco es solo visual.

## Cierre

- **Documentado durante la implementación:** `apps/web/CLAUDE.md` (estructura con `permissions.ts`, rutas nuevas y componentes presentacionales; «Permisos en la interfaz» con las acciones definitivas; tests de rutas también junto a un componente de layout), `apps/web/docs/rutas.md` (árbol, `<main>` en el layout, «Modo de la `StatusBar`», guardas por rol) y `apps/web/docs/diseno.md` (filas de `AppShell`, `TopNav`, `StatusBar` y `Sidebar`; «Solo lectura»; contorno de foco sobre la barra). `docs/web.md`, `dominio.md` y `api-contrato.md` no cambian.
- **Al cerrar:** «Notas» de `fase-2-plan.md` (páginas provisionales que sustituye cada tarea, `staticData.mode` y `<main>` ya puestos, `Sidebar` listo para la 8 y la 9, `roleLabels` para la 16).
- **Deuda:** ninguna nueva; lo de «Fuera de alcance» ya tiene tarea en el plan (8, 9, 14, 15, 16 y 17).
