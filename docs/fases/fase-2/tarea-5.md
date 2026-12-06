# Tarea 5 — Tema y componentes base

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

La web tiene el tema del canvas (tokens, fuentes, foco, solo oscuro), shadcn inicializado y los componentes base listos para las tareas 6–16: los de shadcn retocados (Button, Input, Label, Textarea, Checkbox, NativeSelect, Dialog, AlertDialog, DropdownMenu, Sonner) y los propios `Panel`, `PageHeader` y `LaviSprite`. Zod da los mensajes en español. Una página `/muestrario` (solo en desarrollo) enseña cada componente con sus variantes, y `/estado` ya usa el tema.

**Guías que aplican:** `apps/web/CLAUDE.md`, `apps/web/docs/diseno.md` (manda en todo lo visual: tokens, inventario, patrones), `apps/web/docs/formularios.md` (solo el punto «Mensajes en español») y `apps/web/docs/rutas.md` (árbol de rutas, para añadir `/muestrario`).

## Decisiones

- **Alias `@/` → `src/`** en `tsconfig.app.json` y en Vite (`resolve.tsconfigPaths: true`; si la versión de Vite no lo trae, `resolve.alias`). Se usa para los imports entre carpetas de primer nivel de `src/` (`@/components/ui/button`, `@/lib/api`, `@/features/health/queries`); dentro de una misma feature o carpeta, relativos (`./queries`, `../queries`). — shadcn genera los imports con el alias y lo resuelve con los `paths` del `tsconfig`. Así no hay que corregirlos a mano en cada `shadcn add` (tareas 8, 9 y 11), y se evitan los `../../../`.
- **`/muestrario`, solo en desarrollo:** `beforeLoad` lanza `notFound()` si `!import.meta.env.DEV`. Enseña cada componente con todas sus variantes, y las tareas siguientes le añaden los suyos. — Sin él, esta tarea no tendría nada que revisar a ojo; además, sirve de catálogo vivo de la interfaz.
- **`<Toaster>` en `__root.tsx`**, no en `main.tsx`. — `renderRoute()` monta el router entero: los avisos también salen en los tests sin hacer nada más.
- **`/estado` pasa al tema** (`PageHeader`, `Panel`, `Button`), igual que el `NotFound` de `__root.tsx`. — Es la única página real que existe: así se ve el tema fuera del muestrario.
- **shadcn sobre Radix (paquete `radix-ui`), sin `lucide-react`, `tw-animate-css` ni `next-themes`.** — Lo fija `diseno.md`: glifos en lugar de iconos, nada de animaciones y solo tema oscuro (el `Toaster` lleva `theme="dark"` fijo).
- **`zod` como dependencia directa de la web** (mismo rango que `@jarvis/schemas`, `^4.6.7`). — `z.config()` es global a la copia de Zod. pnpm resuelve una sola versión, así que la configuración de la web llega a los esquemas de `@jarvis/schemas`. Un test lo comprueba.
- **`src/test/setup.ts` importa `@/lib/zod`** — los tests de formularios (tareas 12 en adelante) ven los mensajes en español, como en la app.
- **`Label` con prop `required`**, que añade « *» (`aria-hidden`). — El asterisco sale igual en todas partes. A los lectores de pantalla ya se lo dice el `required` del campo.
- **`Button` con un solo tamaño (44 px).** Si una tarea necesita otro, lo añade ella. — Lo que no se usa no se mantiene.

## Especificación

### Dependencias

- `apps/web/package.json` → `dependencies`: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `sonner`, `@fontsource/jetbrains-mono`, `@fontsource/vt323`, `zod` (`^4.6.7`). Las que añada `shadcn init`/`add` y no estén en esta lista (p. ej. `lucide-react`, `tw-animate-css`, `next-themes`) se quitan.
- shadcn se ejecuta con `pnpm dlx shadcn@latest …` desde `apps/web`; no se instala como dependencia.
- Tras instalar: `pnpm install` en el host y `docker compose up -d --build -V`.
- `pnpm why zod` (desde `apps/web`) debe mostrar una sola versión.

### `components.json` (shadcn)

`rsc: false`, `tsx: true`, `tailwind.css: "src/index.css"`, `tailwind.config: ""` (v4), `cssVariables: true`, y alias `components: "@/components"`, `ui: "@/components/ui"`, `utils: "@/lib/utils"`, `lib: "@/lib"`, `hooks: "@/hooks"`. Estilo y librería base: Radix. Si `init` reescribe `index.css`, se sustituye por el tema de abajo.

### `src/index.css`

- `@import 'tailwindcss'` y las fuentes de `@fontsource`: JetBrains Mono 400, 500 y 700 y VT323 400.
- **Tokens en `:root`**, con los hex de la tabla «Colores» de `diseno.md`. Los alias de shadcn (`card`, `popover`, `secondary`, `muted`, `accent`, `input`, `ring` y sus `-foreground`) apuntan con `var()` a los tokens con color propio. `--radius: 0`.
- **`@theme inline`:** `--color-*` para cada token (incluidos los propios `surface`, `surface-muted`, `strong`, `nav-divider` y `warning`), `--font-sans` y `--font-mono` = JetBrains Mono, `--font-display` = VT323, los `--radius-*` derivados de `--radius` (todos 0) y `--animate-lavi`, con su `@keyframes` (balanceo `translateY(-3px)`, 1.6 s, `steps(2)`, infinito).
- **Capa base:** `color-scheme: dark` en `:root`; `body` con fondo `background`, texto `foreground`, `font-sans`, 14 px / 1.6; `:focus-visible { outline: 2px solid var(--color-ring); outline-offset: 2px }`; borde por defecto `border-border` (como pone shadcn).
- Lo de `NativeSelect` que no se puede expresar cómodamente con clases (`::picker(select)`, `appearance: base-select`, la flecha con `linear-gradient`) va en una clase `.native-select`, en `@layer components`.

### `src/lib/`

- `utils.ts`: `cn(...inputs)` = `twMerge(clsx(inputs))`, el de shadcn.
- `zod.ts`: `z.config(z.locales.es())`, con un comentario que explique por qué ha de ser el primer import de `main.tsx`.
- `main.tsx`: `import './lib/zod'` como **primer** import (antes de `./index.css`). Con `// eslint-disable-next-line simple-import-sort/imports` o un bloque separado por una línea en blanco, lo que mantenga el orden sin pelearse con el lint.

### Componentes shadcn retocados (`src/components/ui/`)

Se generan con `shadcn add` y se ajustan a la tabla «shadcn retocado» de `diseno.md`. En todos:

- Se quitan los anillos de foco (`focus-visible:ring-*`, `ring-offset-*`): el foco lo pone la capa base.
- Se quitan las animaciones (`animate-in`, `fade-*`, `zoom-*`, `slide-*`, `data-[state=…]:animate-*`).
- Se quitan las esquinas redondeadas (`rounded-*`) y las sombras.
- Se cambian los iconos de `lucide-react` por glifos: `×` en `Dialog`, `✓` en `Checkbox` y, en `DropdownMenu`, los que use el submenú o los elementos marcables (`▸`, `✓`). Un botón que solo tiene un glifo lleva `aria-label`.
- Alto mínimo de 44 px en todo lo pulsable.

Concretamente:

| componente     | archivo             | notas de esta tarea                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`       | `button.tsx`        | `cva` con `variant`: `default`, `outline`, `create`, `destructive` y `link` (ver `diseno.md`); sin `size`. `asChild` con `Slot` de Radix. Deshabilitado: `opacity-50` y `cursor-not-allowed`.                                                                                                                                                                                                                                                     |
| `Input`        | `input.tsx`         | Según `diseno.md`. `aria-invalid:border-destructive`.                                                                                                                                                                                                                                                                                                                                                                                             |
| `Textarea`     | `textarea.tsx`      | Como `Input`, con `resize-y` y relleno de 10 px.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Label`        | `label.tsx`         | 12 px, `muted-foreground`. Prop `required?: boolean` → `<span aria-hidden="true"> *</span>` al final.                                                                                                                                                                                                                                                                                                                                             |
| `Checkbox`     | `checkbox.tsx`      | 18 px; marcado, relleno `primary` con «✓» en `primary-foreground`. El muestrario lo enseña dentro de una fila de 44 px con su `Label`.                                                                                                                                                                                                                                                                                                            |
| `NativeSelect` | `native-select.tsx` | Propio, no de shadcn: `<select>` con `className={cn('native-select', …)}` y el resto de props del elemento. Aspecto de `Input`, relleno derecho de 36 px, flecha con dos `linear-gradient` en `muted-foreground` y `appearance: none`; después, `appearance: base-select` en el `select` y en `::picker(select)`, con la lista en `surface`, borde `primary` y opciones de 44 px (la marcada, en `accent`). `aria-invalid` → borde `destructive`. |
| `Dialog`       | `dialog.tsx`        | Fondo oscurecido (`bg-background/80` o similar). Contenido `surface`, borde `primary`, halo `shadow-[0_0_0_6px_…]` con `background` al 60 %, `max-w-md`; por debajo de `md`, a todo el ancho (con 16 px de margen). La × de cierre arriba a la derecha, de 32 px como mínimo, con `aria-label="Cerrar"`. `DialogTitle` como `h2` de 14 px en `strong`. `DialogFooter` en fila, con la acción principal primero.                                   |
| `AlertDialog`  | `alert-dialog.tsx`  | Como `Dialog`, pero con borde `destructive` y sin ×. `AlertDialogAction` y `AlertDialogCancel` con `buttonVariants` (`destructive` y `outline`). El foco en «cancelar» lo pone `ConfirmDialog` (tarea 8), no este archivo.                                                                                                                                                                                                                        |
| `DropdownMenu` | `dropdown-menu.tsx` | Contenido `surface` con borde `primary`; elementos de 44 px, el resaltado (`data-highlighted`) con `accent`/`accent-foreground`; el separador, en `border`. Se pueden dejar las exportaciones que genera shadcn aunque hoy no se usen.                                                                                                                                                                                                            |
| `Toaster`      | `sonner.tsx`        | `theme="dark"`, `position="bottom-right"` y `toastOptions={{ unstyled: true, classNames: … }}`: caja `surface`, borde `border` (`destructive` en los de error), relleno y `gap`. La etiqueta, con la prop `icons`: `success` → `ok` en `primary` y 700; `error` → `error` en `destructive` y 700. Sin botón de cerrar. Sin `next-themes`.                                                                                                         |

### Propios

- **`components/layout/panel.tsx` — `Panel`:** `<section aria-labelledby>` con cabecera (12 px, `muted-foreground`, borde inferior): `h2` con `title` a la izquierda y `aside?: ReactNode` a la derecha. `variant?: 'default' | 'warning' | 'active'` (`cva`): `default`, borde `border` y fondo `surface-muted`; `warning`, borde `warning` y el `aside` en `warning`; `active`, borde `primary` y fondo `surface`. También `className` y `children`. El `id` del título, con `useId()`.
- **`components/layout/page-header.tsx` — `PageHeader`:** `title` (texto del `h1`, en VT323), `context?: ReactNode` (línea bajo el título, 12 px, `muted-foreground`), `actions?: ReactNode` (a la derecha, `flex-wrap` con `gap-2`) y `size?: 'page' | 'hero'`: `page` mide 36 px (32 en el móvil); `hero`, 44 px (40), para el login y la ficha.
- **`components/lavi-sprite.tsx` — `LaviSprite`:** el SVG de píxeles de Lavi, **copiado del canvas** (artboard «Login», `https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D`; se lee con `Artifact` `action: "read"`), con sus colores dentro (no son tokens), `shape-rendering="crispEdges"`, `role="img"`, `aria-label="Lavi, la mascota"`, `animate-lavi motion-reduce:animate-none`. Props: `bubble?: ReactNode` (bocadillo al lado, borde `border`, fondo `surface`, con el pico si el canvas lo dibuja) y `className`. El tamaño, el del canvas.

### Rutas

- **`routes/muestrario.tsx`:** `beforeLoad` que lanza `notFound()` fuera de desarrollo; el componente es `ShowcasePage`, de `features/showcase/components/showcase-page.tsx`. Una sección por grupo, con un `h2` cada una: tokens (muestras de color con su nombre y tipografía), botones (todas las variantes, también deshabilitado y con `asChild` sobre un `<Link>`), campos (`Input` normal, con error y su mensaje según «Errores en formularios», `type="date"`; `Textarea`; `NativeSelect`; `Checkbox`; `Label` obligatorio), diálogo (un `Dialog` con un formulario corto de ejemplo, «prestar ⏎» y «cancelar»), confirmación (un `AlertDialog` «¿borrar «X»?»), menú (un `DropdownMenu` «sesión: X ▾»), avisos (botones que lanzan `toast.success` y `toast.error`), paneles (las tres variantes), `PageHeader` (`page` y `hero`, con contexto y acciones) y Lavi con bocadillo. Los ejemplos no hacen peticiones.
- **`routes/estado.tsx` y `features/health/components/health-status.tsx`:** `PageHeader` con `~/estado`; un `Panel` (título «api») con el texto de estado (`role="status"`, como ahora) y un `Button` `outline` «comprobar de nuevo» («comprobando…» mientras carga). El texto de estado y los nombres accesibles no cambian: el test existente debe seguir en verde sin tocarlo. Relleno de página según `diseno.md` (`px-4 py-4 md:px-7 md:py-5`).
- **`routes/__root.tsx`:** monta `<Toaster />`. `NotFound` con el tema: el texto y un `Button` `outline` con `asChild` sobre el `<Link to="/">` «volver al inicio».

### Documentación

- `apps/web/CLAUDE.md`:
  - en «Estructura», `main.tsx` ya no monta `<Toaster>`; añadir `routes/muestrario.tsx`, `features/showcase` y `components.json`;
  - en «Reglas que valen siempre», la regla del alias `@/`;
  - en «Desarrollo», `/muestrario`.
- `docs/web.md`, «Arranque»: el paso 4 ya no monta el `<Toaster>` (va en `__root.tsx`, y se dice por qué). Una línea sobre el alias `@/`.
- `apps/web/docs/rutas.md`: `muestrario.tsx` en el árbol.
- `apps/web/docs/diseno.md`:
  - un apartado breve «Añadir un componente de shadcn»: `pnpm dlx shadcn@latest add X` desde `apps/web`, la lista de retoques de arriba (anillos, animaciones, esquinas, iconos, 44 px), quitar las dependencias que no se usan y añadirlo a `/muestrario`;
  - en la intro de «Componentes», que `/muestrario` los enseña todos.
- `apps/web/README.md`: un apartado corto sobre `/muestrario`.
- Las tablas de los `.md` tocados, formateadas con `prettier --write --ignore-path /dev/null <archivo>` (ver «Notas» del plan).

## Archivos

- `apps/web/package.json`, `pnpm-lock.yaml` — modificar: dependencias.
- `apps/web/components.json` — crear (shadcn).
- `apps/web/tsconfig.app.json`, `apps/web/vite.config.ts` — modificar: alias `@/`.
- `apps/web/src/index.css` — modificar: tema completo.
- `apps/web/src/lib/utils.ts`, `src/lib/zod.ts`, `src/lib/zod.test.ts` — crear.
- `apps/web/src/main.tsx`, `src/test/setup.ts` — modificar: import de `zod.ts`; alias.
- `apps/web/src/components/ui/{button,input,textarea,label,checkbox,native-select,dialog,alert-dialog,dropdown-menu,sonner}.tsx` — crear.
- `apps/web/src/components/layout/{panel,page-header}.tsx`, `src/components/lavi-sprite.tsx` — crear.
- `apps/web/src/routes/muestrario.tsx`, `src/features/showcase/components/showcase-page.tsx` — crear.
- `apps/web/src/routes/__root.tsx`, `routes/estado.tsx`, `features/health/components/health-status.tsx` — modificar: tema, `Toaster` e imports con `@/`.
- `apps/web/src/routeTree.gen.ts` — regenerado por el plugin.
- Los imports relativos entre carpetas de primer nivel que ya existen (`routes/` → `features/`, `features/` → `lib/`, `test/`) — modificar: pasan a `@/`.
- `apps/web/CLAUDE.md`, `apps/web/README.md`, `apps/web/docs/diseno.md`, `apps/web/docs/rutas.md`, `docs/web.md` — modificar: ver «Documentación».

## Subtareas

- [x] **5.1 — Tema y base:** dependencias, alias `@/` (y conversión de los imports existentes), `shadcn init` (`components.json`, `utils.ts`), `index.css` completo (tokens, fuentes, `@theme inline`, capa base, `animate-lavi`), `lib/zod.ts` en `main.tsx` y `setup.ts`, y `/muestrario` con la sección de tokens y tipografía. Documentación: alias y `/muestrario` (`CLAUDE.md`, `rutas.md`, `README.md`). Tests: `zod.test.ts`.
- [x] **5.2 — Controles de formulario:** `Button`, `Input`, `Textarea`, `Label`, `Checkbox` y `NativeSelect` (con su `.native-select` en `index.css`); sus secciones del muestrario. Documentación: «Añadir un componente de shadcn» en `diseno.md`. Tests: ninguno nuevo.
- [x] **5.3 — Superposiciones y avisos:** `Dialog`, `AlertDialog`, `DropdownMenu` y `Toaster` (montado en `__root.tsx`); sus secciones del muestrario. Documentación: `Toaster` en `CLAUDE.md` y `docs/web.md`. Tests: ninguno nuevo.
- [x] **5.4 — Propios y `/estado`:** `Panel`, `PageHeader` y `LaviSprite`; sus secciones del muestrario; `/estado` y `NotFound` con el tema. Tests: el de `health-status` sigue en verde sin cambios.

## Tests

Ninguno obligatorio: no hay auth, roles, permisos ni herramientas del asistente.

- [x] `zod.test.ts`: con `setup.ts` cargando `@/lib/zod`, un esquema de `@jarvis/schemas` con un campo obligatorio vacío o ausente (p. ej. `LoginRequestSchema` sin `email`) da un mensaje en español. Comprueba que la web y `@jarvis/schemas` comparten la copia de Zod.
- [x] `health-status.test.tsx` sigue en verde sin modificarlo (con `/estado` ya en el tema).
- [x] Verificación manual en `/muestrario` (`docker compose up -d`, `http://localhost:5173/muestrario`): cada variante como en `diseno.md`; foco visible con el teclado; Esc cierra el diálogo y el foco vuelve al botón; sin esquinas redondeadas ni animaciones (salvo Lavi); el muestrario se ve bien a 375 px de ancho.

## Conceptos nuevos

- **Tokens de diseño con variables CSS y `@theme inline` (Tailwind v4):** los colores viven una sola vez en `:root`, y Tailwind genera las clases (`bg-primary`) que apuntan a ellos. Cambiar el tema es cambiar una variable.
- **shadcn/ui no es una librería:** copia el código del componente en el proyecto (`components/ui/`), sobre Radix, que aporta el comportamiento accesible (foco, ARIA, Esc). Por eso se puede retocar sin pelear con la librería, pero las actualizaciones no llegan solas.
- **`cva` (class-variance-authority):** define las variantes de un componente (`variant: 'default' | 'outline'…`) como un mapa de clases tipado.
- **Alias de imports (`@/`):** el compilador (`paths`) y el empaquetador (Vite) resuelven `@/x` a `src/x`. Los dos deben coincidir: si solo lo sabe TypeScript, compila pero falla al ejecutar.
- **Configuración global de Zod (`z.config`)** y por qué depende de que solo haya una copia del paquete en el monorepo.
- **El `type` por defecto de `<button>` es `submit`:** dentro de un `<form>`, cualquier botón sin `type` envía el formulario. Por eso `Button` pone `type="button"` si no se le pasa otro, y el de enviar lo pide con `type="submit"`.

## Fuera de alcance

- `Table` → tarea 8; `ToggleGroup` → 9; `Popover` + `Command` → 11 (cada uno con su `shadcn add` y su sección del muestrario).
- `AuthLayout`, `RouteError` y el login → tarea 6; `AppShell`, `TopNav`, `StatusBar` y `Sidebar` → 7.
- `ConfirmDialog` (y el foco en «cancelar»), `EmptyState`, `SearchBox` y `Pagination` → tarea 8.
- Tema claro: no hay (decisión del plan).

## Registro de implementación

### 5.1 — Tema y base

**Archivos:** `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/components.json` (nuevo), `apps/web/tsconfig.json`, `apps/web/tsconfig.app.json`, `apps/web/vite.config.ts`, `src/index.css`, `src/lib/utils.ts` (nuevo), `src/lib/zod.ts` (nuevo), `src/lib/zod.test.ts` (nuevo), `src/main.tsx`, `src/test/setup.ts`, `src/test/render.tsx`, `src/features/health/queries.ts`, `src/features/health/components/health-status.test.tsx`, `src/routes/estado.tsx`, `src/routes/muestrario.tsx` (nuevo), `src/features/showcase/components/showcase-page.tsx` (nuevo), `src/routeTree.gen.ts` (regenerado), `apps/web/CLAUDE.md`, `apps/web/README.md`, `apps/web/docs/rutas.md`, `docs/web.md`.

**Desviaciones y porqués:**

- **`shadcn init` no se ha podido usar tal cual.** Pide un preset (se eligió Lyra: esquinas rectas y monoespaciada) y, además de `components.json`, instaló `@phosphor-icons/react`, `tw-animate-css`, `shadcn`, `cn` y `@fontsource-variable/jetbrains-mono`, reescribió `index.css` y creó `button.tsx` y `utils.ts` en una carpeta literal `@/`. Se revirtió todo menos `components.json`; `utils.ts` se escribió a mano con el `cn` de la especificación.
- **`paths` también en `tsconfig.json` (el de solución).** Por eso salió la carpeta `@/`: shadcn lee los `paths` de `tsconfig.json`, no de `tsconfig.app.json` (es lo que indica su guía para Vite). Con ellos repetidos allí, `shadcn info` resuelve `ui` → `src/components/ui`; `tsc -b` no se ve afectado (el de solución no compila nada). Documentado en la regla del alias de `apps/web/CLAUDE.md`.
- **`components.json`:** `style: "radix-lyra"` (lo fija el preset) e `iconLibrary: "lucide"` en lugar del `phosphor` del preset, para que `shadcn add` traiga los iconos que la especificación y `diseno.md` dicen quitar (`lucide-react`). Quedan los campos que añade shadcn (`menuColor`, `menuAccent`, `registries`).
- **`health-status.test.tsx`:** solo cambian sus dos imports a `@/test/…` (la especificación pide convertir los imports a `test/`); sus aserciones no se tocan. `render.tsx` → `@/router` por la misma regla.
- **`docs/web.md`:** la línea del alias va en esta subtarea (en la especificación, `docs/web.md` estaba en la 5.3 junto al `Toaster`); el paso 4 del `Toaster` se deja para la 5.3.
- **Muestrario:** el título es un `h1` con clases sueltas hasta que exista `PageHeader` (5.4, que debería cambiarlo). Las muestras de color enseñan el nombre del token, no el hex (así no hay hex sueltos en un componente).

**Para la revisión:**

- `--animate-lavi` y `@keyframes lavi` no aparecen en el CSS compilado hasta que algo use `animate-lavi` (Tailwind solo emite lo usado): se verá en la 5.4. El `@keyframes` copia el del canvas (`50% { translateY(-3px) }`, `steps(2)`).
- Los `--radius-*` van de `xs` a `4xl`, todos `var(--radius)` = 0, para cubrir todas las clases `rounded-*` de Tailwind; `rounded-full` no se toca.
- `pnpm why zod` (desde `apps/web`): una sola versión (4.6.7). El test lo confirma: el mensaje de `LoginRequestSchema` sin `email` sale en español («Entrada inválida: se esperaba texto, recibido indefinido»); sin `@/lib/zod` en `setup.ts` salía en inglés.
- `docker compose up -d --build -V` hecho; `/muestrario` responde 200 en el contenedor y los tests pasan también dentro.

### 5.2 — Controles de formulario

**Archivos:** `src/components/ui/{button,input,textarea,label,checkbox,native-select}.tsx` (nuevos), `src/index.css` (`.native-select` en `@layer components`), `src/features/showcase/components/showcase-page.tsx` (secciones «botones» y «campos»), `apps/web/docs/diseno.md`.

**Desviaciones y porqués:**

- **`shadcn add` volvió a meter el paquete `cn`** y generó `import { cn } from "cn"` (por el estilo `radix-lyra` de `components.json`); `lucide-react` lo importa `checkbox.tsx` pero no lo instaló. Se restauró el `package.json` (el lockfile queda igual que antes) y los cinco componentes se reescribieron enteros sobre lo generado: el estilo Lyra trae tamaños de 32 px, `text-xs`, variantes `secondary`/`ghost` y `size`, que no casaban con la especificación. Documentado como paso 3 de «Añadir un componente de shadcn».
- **`diseno.md`:** además del apartado «Añadir un componente de shadcn», va ya la línea de la intro de «Componentes» sobre `/muestrario` (la especificación no la asignaba a ninguna subtarea). Al apartado se le añade «colores y variantes, según las tablas» y quitar las transiciones, que la especificación no lista pero se siguen de «sin animaciones».
- **`Button create`:** borde discontinuo en `border` (no `primary`) y texto `primary`, como el «+ nuevo libro» del canvas (artboard «Libros»); `diseno.md` no fija el color del borde.

**Para la revisión:**

- **Hover** (la especificación no lo fija): `default`/`destructive` al 85 %, `outline`/`create` con borde `primary`, `link` a `strong` (como `a:hover` del canvas). Con `not-disabled:hover:` en vez de `pointer-events-none`, para que el deshabilitado enseñe `cursor-not-allowed`. Sin `transition`.
- **`link`:** subrayado y `px-0` (en el canvas los enlaces de fila van subrayados y pegados al texto). **`destructive`** sin negrita (la especificación solo pide relleno y color de texto).
- **`Checkbox`:** `data-[state=checked]:` (lo que pone Radix), no el `data-checked:` que generó shadcn. El «✓» va con `aria-hidden` para que no entre en el nombre accesible.
- **`Label`** sin `flex` (lo traía shadcn): en un contenedor flex se pierde el espacio de « *». En el muestrario, la etiqueta del checkbox va a 14 px `foreground` («activo» es el texto de la fila, no una etiqueta de campo).
- **`.native-select`:** la flecha copia las posiciones del canvas (`calc(100% - 19px)` y `- 14px`, 5 px). `appearance: base-select` y `::picker(select)` van en `@supports (appearance: base-select)`, no como segunda declaración: así Lightning CSS (Tailwind) no puede fusionar las dos `appearance`, y se ha comprobado que llegan al CSS servido. Con `base-select` se oculta `::picker-icon` (la flecha ya la dibujan los degradados); el `::checkmark` de la opción marcada se deja como lo pone el navegador.
- Con `base-select`, el valor salía arriba en vez de centrado en los 44 px: dentro del `@supports`, `.native-select` lleva `display: flex; align-items: center`.
- No se ha mirado en un navegador: queda para la verificación manual del final de la tarea.

### 5.3 — Superposiciones y avisos

**Archivos:** `src/components/ui/{dialog,alert-dialog,dropdown-menu,sonner}.tsx` (nuevos), `src/routes/__root.tsx` (`<Toaster />`), `src/features/showcase/components/showcase-page.tsx` (secciones «diálogo», «confirmación», «menú» y «avisos»), `apps/web/CLAUDE.md` (`main.tsx` sin `<Toaster>`; línea de `__root.tsx`), `docs/web.md` (paso 4 del arranque).

**Desviaciones y porqués:**

- **`shadcn add`, otra vez a medias:** `dialog` y `alert-dialog` dependen de `button` y se quedaron parados en la pregunta de sobrescribirlo; se generaron con `--overwrite` y se restauró `button.tsx` (idéntico al de la 5.2). Volvió a añadir `cn` y `next-themes` al `package.json`: restaurados `package.json` y `pnpm-lock.yaml` (iguales que antes), así que no hace falta reconstruir el contenedor. Los cuatro archivos se reescribieron sobre lo generado (Lyra: `text-xs`, `ring-1`, `data-open:` de Base UI en lugar del `data-state` de Radix, `size` en los botones).
- **`DialogBody` y `AlertDialogBody`** (no los trae shadcn): el canvas tiene cabecera con borde inferior a todo el ancho, cuerpo y pie con 14 px de relleno; con el relleno en el `Content` el borde de la cabecera no llegaría a los lados. La × va en posición absoluta sobre la cabecera (`pr-12` le deja sitio).
- **`AlertDialog`:** `AlertDialogAction` es siempre `destructive` (sin prop `variant`) y `AlertDialogCancel`, siempre `outline`; se quita `AlertDialogMedia` (icono, no se usa) y el `size` del contenido. `AlertDialogContent` reutiliza `dialogContentClassName`, exportado de `dialog.tsx`, cambiando el borde.
- **`DialogTitle` sin negrita:** en el canvas el `h2` sale en negrita (la del navegador), pero `diseno.md` lo fija en 14 px `strong` sin peso, como el título de panel.
- **`DropdownMenuContent`:** sin el `w-(--radix-dropdown-menu-trigger-width)` de shadcn (el menú de sesión es más ancho que su botón); `min-w` del ancho del disparador. El ancho lo pone quien lo usa (el muestrario, `w-65` = 260 px, como el canvas). `align` sigue en `start` por defecto.
- **Avisos:** con `unstyled: true` Sonner sigue inyectando CSS sin capa (transición de 400 ms, `outline: none`, fuente del sistema), que gana a cualquier utilidad de Tailwind. Se pisa con `!` (`transition-none!`, contorno de foco y `shadow-none!` en `:focus-visible`) y `font-sans` en el aviso. El borde de error va con `data-[type=error]:` (atributo que pone Sonner) en lugar de `classNames.error`: Sonner concatena las clases y con dos `border-*` no se sabría cuál gana. La caja de la etiqueta (`classNames.icon`) lleva `shrink-0`: sin el aspecto de Sonner pierde su `flex-shrink: 0` y, con el `overflow-wrap: anywhere` del aviso, «error» se partía en dos líneas (visto a ojo en el muestrario).

**Para la revisión:**

- **Foco en «cancelar»:** Radix `AlertDialog` ya lo pone por defecto en `AlertDialogCancel`, sin hacer nada (en el muestrario se ve). La tarea 8 puede que no tenga que añadir nada en `ConfirmDialog`.
- **Opciones del menú sin contorno de foco** (`outline-none`): Radix marca la opción con foco con `data-highlighted`, que ya la pinta en `accent`; el contorno de 2 px con separación se saldría del menú. El disparador sí lo lleva.
- **Halo:** `shadow-[0_0_0_6px_color-mix(in_oklab,var(--color-background)_60%,transparent)]` (el canvas usa `rgba(19,16,29,.6)`); comprobado en el CSS servido, como `w-(--width)`, los `!` y los `data-highlighted:`.
- **Diálogo en el móvil:** `w-[calc(100%-2rem)]` (16 px por lado), `md:max-w-md`, y `max-h-[calc(100dvh-2rem)]` con `overflow-y-auto` para que el pie no se salga con el teclado abierto.
- Los devtools del router siguen abajo a la derecha, donde salen los avisos (solo en desarrollo).
- No se ha mirado en un navegador: queda para la verificación manual del final de la tarea. El log del contenedor tiene un error de «Failed to resolve import "cn"» de los segundos en que shadcn sobrescribió `button.tsx`; ya no se reproduce.

### 5.4 — Propios y `/estado`

**Archivos:** `src/components/layout/panel.tsx` (nuevo), `src/components/layout/page-header.tsx` (nuevo), `src/components/lavi-sprite.tsx` (nuevo), `src/features/showcase/components/showcase-page.tsx` (título con `PageHeader`; secciones «paneles», «cabecera de página» y «lavi»), `src/features/health/components/health-status.tsx`, `src/routes/estado.tsx`, `src/routes/__root.tsx`.

**Desviaciones y porqués:**

- **`Panel` sin relleno en el cuerpo:** la especificación no lo fija y en el canvas cambia según el contenido (lista de la ficha 12 px, formularios de mi cuenta 16 px, tablas pegadas al borde). Cada uso pone el suyo; la cabecera copia la del canvas (`px-3 py-1.5`, `flex-wrap`, `gap-3`) y su borde inferior es siempre `border`, también en `warning` (como en el canvas).
- **`LaviSprite`:** los píxeles van como una rejilla de letras (una por píxel) con su paleta, y el SVG se arma uniendo los tramos de cada fila: salen los mismos `rect` que en el canvas, pero el dibujo se lee en el código. Tamaño 126 × 112 (`viewBox` 18 × 16). El bocadillo copia el del canvas (`px-3.5 py-2.5`, `mb-6`, Lavi y bocadillo alineados abajo con `gap-5`); el canvas no dibuja pico, así que no lo lleva. El componente es la fila Lavi + bocadillo (con `className` en el contenedor).
- **`NotFound`:** «volver al inicio» en minúscula (textos de interfaz, `diseno.md`); ningún test lo buscaba.

**Para la revisión:**

- **Título del `Panel` en 12 px `muted-foreground`**, como piden la especificación, la fila de `Panel` de `diseno.md` y el canvas. La tabla de tipografía de `diseno.md` dice otra cosa («título de panel y de diálogo (`h2`) · 14 px, `strong`»): habría que corregir esa fila (vale para el diálogo, no para el panel).
- **Contexto de `PageHeader` en 12 px `muted-foreground`** (especificación); en la ficha del canvas va a 14 px con el autor en `foreground`. Lo decidirá la tarea 10 si hace falta.
- `PageHeader` alinea título y acciones abajo (`items-end`) y deja 6 px entre título y contexto, como la ficha del canvas. `title` es `string`.
- `HealthStatus` pone el `Panel` («api», `max-w-xl`) con el cuerpo en `p-4`; el texto `role="status"` y el botón no cambian de nombre accesible: `health-status.test.tsx` pasa sin tocarlo.
- `animate-lavi` y `motion-reduce:animate-none` ya llegan al CSS servido, con el `@keyframes lavi`.
- No se ha mirado en un navegador: queda la verificación manual del final (sección «Tests»), sin marcar.

### Mejoras de la revisión — R4

**Archivos:** `src/components/ui/button.tsx`, `apps/web/docs/diseno.md` (fila de `Button`).

- `Button` pone `type="button"` si no se le pasa `type` y no es `asChild` (con `asChild` pasa el `type` tal cual, para no meter un `type` en un `<Link>`). El de enviar del muestrario ya lleva `type="submit"`.
- Añadido a la fila de `Button` de `diseno.md` que los de enviar llevan `type="submit"`, para que las tareas de formularios no lo olviden.

## Revisión

Resultado: lista para terminar (tercera vuelta: R4 aplicada y comprobada; nada nuevo).

Tercera vuelta: `type` sale de `props`, así que el `{...props}` no lo pisa; con `asChild` pasa tal cual, y los disparadores de Radix ya ponen `type="button"`. El único `submit` es el del muestrario. Typecheck, lint, Prettier y tests de la web (9) en verde.

Segunda vuelta: typecheck, lint, Prettier y tests (api-client 25, api 389, web 9) en verde. `pnpm why zod`: una sola versión (4.6.7); en `package.json` no queda `lucide-react`, `tw-animate-css`, `next-themes`, `cn` ni `shadcn`.

- [x] **R1 · recomendable · `docs/fases/fase-2/tarea-5.md` («Tests»)** — La verificación manual en `/muestrario` sigue sin hacer, y nadie ha visto las cuatro subtareas en un navegador → hazla tú antes de `/jarvis-finish`: variantes contra `diseno.md`, foco visible con Tab, Esc en el diálogo (el foco vuelve a «prestar…»), foco inicial en «cancelar ⎋» de la confirmación, sin esquinas ni animaciones (salvo Lavi), `NativeSelect` abierto y la página a 375 px. Lo que falle, a `/jarvis-implement`. Es lo único de «Tests» sin marcar.
- [ ] **R2 · opcional · trivial · `apps/web/docs/diseno.md:63,67` y `showcase-page.tsx:117`** (descartada: no elegida en la segunda vuelta) — La tabla de tipografía pone el título de panel a 14 px `strong`, y el `Panel` (especificación, fila de `Panel` de la guía y canvas) lo lleva a 12 px `muted-foreground`. El muestrario copia el error → la fila pasa a «título de diálogo (`h2`)», la de 12 px a «etiquetas, ayudas, cabeceras de tabla y de panel», y el texto del muestrario igual. Lo avisa el propio registro de la 5.4; si no, la tarea 7 u 8 copiará la fila equivocada.
- [ ] **R3 · opcional · trivial · `apps/web/src/components/ui/alert-dialog.tsx:9`** (descartada: no elegida en la segunda vuelta) — El comentario dice que el foco en «cancelar» lo pone `ConfirmDialog`, pero Radix ya lo pone solo en `AlertDialogCancel` (registro de la 5.3) → «Radix pone el foco inicial en `AlertDialogCancel`: un Intro sin pensar no borra nada». Así la tarea 8 no añade un `onOpenAutoFocus` que sobra.
- [x] **R4 · opcional · `apps/web/src/components/ui/button.tsx:35`** (aceptada) — `Button` no fija `type`, así que dentro de un `<form>` cualquier botón sin `type` envía el formulario (p. ej. un «+ añadir» o «quitar» dentro del formulario de libro, tareas 11–12). El de `/estado` lo llevaba explícito antes de esta tarea → `type = 'button'` por defecto cuando no es `asChild` (el de enviar lo pide con `type="submit"`, como ya hace el muestrario). Es lo que hace HTML al revés, pero evita el fallo más típico de formularios en React; los `Close`/`Cancel` de Radix ya ponen `type="button"`, por eso hoy no se nota.

## Cierre

- **Documentado durante la implementación:** alias `@/`, `/muestrario`, `<Toaster>` en `__root.tsx` y estructura (`apps/web/CLAUDE.md`, `apps/web/README.md`, `apps/web/docs/rutas.md`, `docs/web.md`); «Añadir un componente de shadcn» y `type="submit"` en `Button` (`apps/web/docs/diseno.md`).
- **Al cerrar, en `apps/web/docs/diseno.md`:** partes de `Dialog`/`AlertDialog` (`Header` · `Body` · `Footer`, relleno en cada parte) y el cuerpo del `Panel` sin relleno; corregida la tabla de tipografía (R2: el título de panel va a 12 px `muted-foreground`; 14 px `strong` es solo el de diálogo), también en el muestrario.
- **Para otras tareas** («Notas» de `fase-2-plan.md`): tarea 8, el foco de `ConfirmDialog` ya lo pone Radix (y hay que corregir el comentario de `alert-dialog.tsx`, R3); tarea 10, el tamaño del contexto de `PageHeader`.
- Sin deuda nueva.
