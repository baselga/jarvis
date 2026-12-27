# Diseño: tokens, componentes y patrones

Léela si tocas el aspecto, un componente o un patrón de interfaz (diálogos, avisos, vacío, móvil). Cuándo sale cada aviso o error lo decide `datos.md`; cómo se recogen los errores de un formulario, `formularios.md`.

Referencia visual: canvas [«Jarvis — vistas de la fase 2»](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D). **Esta guía manda sobre el canvas:** donde no coinciden, vale lo de aquí (ver «Diferencias con el canvas»). Los textos en gris del canvas que explican comportamiento son notas de diseño, no textos de la interfaz.

## Principios

- **Estética de consola:** todo en monoespaciada, bordes de 1 px, sin esquinas redondeadas y sin sombras (salvo el halo del diálogo).
- **Solo tema oscuro.** No hay tema claro ni conmutador.
- **Títulos como rutas:** `~/libros`, `~/libros/nuevo`, `~/catálogo/autores`. La ficha de un libro lleva su título.
- **Textos de interfaz en minúscula** (etiquetas, botones, pestañas, títulos de panel). Los nombres propios y los datos, como vengan.
- **Glifos en vez de iconos** (`× ▾ ‹ › ⏎ ⎋ ★ ▸ ✓`), sin librería de iconos: encajan con la consola y no suman dependencias.
- **Lo que el rol no puede hacer se oculta**, no se deshabilita (regla de `apps/web/CLAUDE.md`, con `can(role, action)`).

## Tokens

Viven en `src/index.css` (tarea 5): variables en `:root` y `@theme inline` para que Tailwind genere las clases (`bg-primary`, `text-muted-foreground`, `border-border`). Nunca un hex suelto en un componente.

### Colores

Los nombres son los de shadcn, más los propios que faltan (`surface`, `surface-muted`, `strong`, `nav-divider`, `warning`): así los componentes de shadcn toman el tema sin retocar sus clases.

| token                           | hex       | clase de ejemplo          | uso                                                                       |
| ------------------------------- | --------- | ------------------------- | ------------------------------------------------------------------------- |
| `background`                    | `#13101d` | `bg-background`           | fondo de página y de campos                                               |
| `surface` (= `card`, `popover`) | `#1b1630` | `bg-surface`              | formulario principal, diálogos, buscador, menús, avisos, fila en edición  |
| `surface-muted`                 | `#17132a` | `bg-surface-muted`        | `Panel` (datos de la ficha, mi cuenta, resetear contraseña)               |
| `foreground`                    | `#ddd3fb` | `text-foreground`         | texto normal                                                              |
| `strong`                        | `#efe9ff` | `text-strong`             | títulos, enlaces de fila, datos destacados, texto de los campos           |
| `muted-foreground`              | `#a195d6` | `text-muted-foreground`   | etiquetas, ayudas, contadores, cabeceras de tabla, «—»                    |
| `border` (= `input`)            | `#3a2f66` | `border-border`           | bordes, separadores punteados de tabla                                    |
| `primary` (= `ring`)            | `#b9a6f5` | `bg-primary`              | barra de navegación, botón principal, enlaces, foco, selección, lo activo |
| `primary-foreground`            | `#1a1330` | `text-primary-foreground` | texto sobre `primary` y sobre `destructive`; fondo de la pestaña actual   |
| `nav-divider`                   | `#8f7bdc` | `border-nav-divider`      | separador de las dos filas del `TopNav` en el móvil                       |
| `destructive`                   | `#ff9db0` | `text-destructive`        | errores, borrar                                                           |
| `warning`                       | `#f2c48d` | `text-warning`            | «prestado», préstamo activo                                               |

Alias de shadcn que no tienen color propio: `card-foreground` y `popover-foreground` = `foreground`; `secondary` = `surface` y `muted` = `surface-muted` (con `foreground` y `muted-foreground` encima); `accent` = `primary` y `accent-foreground` = `primary-foreground` (opción resaltada de un menú o un combobox, como en el canvas). Los colores de Lavi no son tokens: viven en `LaviSprite`.

**Contraste** (WCAG; texto normal pide 4.5:1). Todos los pares que se usan pasan, así que no hay tonos ajustados:

| texto              | sobre `background` | sobre `surface` | sobre `surface-muted` |
| ------------------ | ------------------ | --------------- | --------------------- |
| `foreground`       | 13.2               | 12.3            | 12.7                  |
| `strong`           | 15.9               | 14.8            | 15.3                  |
| `muted-foreground` | 7.0                | 6.5             | 6.7                   |
| `primary`          | 8.8                | 8.2             | 8.5                   |
| `destructive`      | 9.6                | 8.9             | 9.2                   |
| `warning`          | 11.7               | 10.8            | 11.2                  |

`primary-foreground` sobre `primary`: 8.3 · sobre `destructive`: 9.1 · sobre `nav-divider`: 5.1. `strong` sobre `primary-foreground` (pestaña actual): 15.1. El contorno de foco (`primary` sobre `background`) da 8.8.

El borde `border` sobre `background` da 1.6:1, por debajo del 3:1 que pide WCAG para los bordes de los controles. Se acepta como en el canvas: cada campo lleva su etiqueta visible y el foco se marca en `primary`. Si molesta en el uso real, el ajuste es un tono de `input` más claro solo para los campos.

### Tipografía

- **JetBrains Mono** (400, 500, 700) para todo y **VT323** para los títulos de página, servidas con `@fontsource/jetbrains-mono` y `@fontsource/vt323` (sin depender de Google Fonts). Variables `--font-sans` y `--font-mono` = JetBrains Mono; `--font-display` = VT323 (`font-display`).
- **Escala:**

  | uso                                              | tamaño                 | estilo                                 |
  | ------------------------------------------------ | ---------------------- | -------------------------------------- |
  | cuerpo                                           | 14 px / 1.6            | `foreground`                           |
  | etiquetas, ayudas, cabeceras de tabla y de panel | 12 px                  | `muted-foreground`                     |
  | leyendas                                         | 11 px                  | `muted-foreground`                     |
  | título de página (`h1`)                          | 36 px (32 en el móvil) | VT323, 400, `line-height: 1`, `strong` |
  | título de login y de ficha (`h1`)                | 44 px (40 en el móvil) | igual                                  |
  | título de diálogo (`h2`)                         | 14 px                  | JetBrains Mono, `strong`               |
  | botón principal, marca, pestaña actual           | 14 px                  | 700                                    |

### Espaciado y tamaños

- **Escala de Tailwind.** Huecos habituales: 4, 8, 12, 16, 20 y 28 px (`gap-1`, `gap-2`, `gap-3`, `gap-4`, `gap-5`, `gap-7`).
- **Relleno de página:** `20px 28px` (`px-7 py-5`); 16 px en el móvil.
- **Ancho máximo del contenido**, según la pantalla: login 520 px, cuenta 1000, formulario de libro 1100, ficha 1200; los listados (libros, catálogo, lecturas, usuarios) ocupan todo el ancho.
- **Lateral:** 260 px (`Sidebar`).
- **Alto mínimo de 44 px en todo lo pulsable:** botones, campos, filas de tabla, opciones de menú y de combobox, enlaces de fila. Excepción: la × de un chip y de un diálogo, de 32 px como mínimo. Las cabeceras de tabla, 32 px.

### Bordes, foco y movimiento

- **`--radius: 0`:** ninguna esquina redondeada, tampoco en lo que trae shadcn.
- **Borde de 1 px:** `border` por defecto; `primary` en lo activo o abierto (formulario principal, diálogo, menú, combobox abierto, chip); `warning` en el panel del préstamo activo; `destructive` en la confirmación de borrar y en un campo con error. **Discontinuo** en las acciones de crear («+ nuevo libro», el campo «+ nuevo autor…») y en las notas de estado vacío.
- **Foco visible:** contorno `primary` de 2 px con 2 px de separación (`outline: 2px solid var(--color-ring); outline-offset: 2px`) en `:focus-visible`, puesto una vez en la capa base de `index.css`. Los anillos de shadcn (`focus-visible:ring-*`) se quitan al retocar cada componente para que no haya dos.
- **Movimiento:** la única animación es el balanceo de Lavi (`translateY(-3px)`, 1.6 s, `steps(2)`), desactivada con `prefers-reduced-motion: reduce`. Diálogos, menús y avisos aparecen sin animar (se quitan las de shadcn).
- **`color-scheme: dark`** en `:root`: los controles nativos (fecha, select, barras de desplazamiento) salen oscuros sin estilarlos uno a uno.

## Componentes

Tres orígenes: **shadcn retocado** (se genera con `shadcn add` en `components/ui/` y se ajusta al tema), **nativo con estilo** (un elemento HTML con nuestras clases) y **propio**. La tarea es la primera que lo usa; quien lo crea lo deja listo para las siguientes. Un componente que solo usa una feature (p. ej. la fila de renombrar del catálogo) va en su `features/<tema>/components/`, no aquí. `/muestrario` (solo en desarrollo) los enseña todos con sus variantes.

En los componentes de shadcn que traigan un icono de `lucide-react` se cambia por su glifo (`×` en el cierre de `Dialog`, `✓` en `Checkbox`, `▾` en el disparador de un menú) y no se instala `lucide-react`. Un botón que solo tiene un glifo lleva `aria-label` («Cerrar», «Quitar género»).

### shadcn retocado (`src/components/ui/`)

| componente            | archivo                      | variantes y notas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | tarea |
| --------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `Button`              | `button.tsx`                 | `default`: relleno `primary`, texto `primary-foreground` en 700. `outline`: borde `border`, texto `foreground`. `create`: borde discontinuo y texto `primary`, para «+ nuevo…». `destructive`: relleno `destructive`, texto `primary-foreground`; solo en confirmaciones. `link`: texto `primary` sin borde, alto 44 px («editar», «borrar», «corregir» en las filas). Los de enviar terminan en «⏎» («guardar ⏎») y llevan `type="submit"`: por defecto es `type="button"`, para que un «+ añadir» dentro de un `<form>` no lo envíe. Con `asChild` sirve para un `<Link>` con aspecto de botón. | 5     |
| `Input`               | `input.tsx`                  | Fondo `background`, borde `border`, texto `strong`, alto 44 px, relleno lateral 10 px. Con `aria-invalid`, borde `destructive`. También `type="date"` (ver «Fechas»).                                                                                                                                                                                                                                                                                                                                                                                                                             | 5     |
| `Textarea`            | `textarea.tsx`               | Como `Input`, relleno 10 px, `resize: vertical`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 5     |
| `Label`               | `label.tsx`                  | 12 px, `muted-foreground`. Obligatorio con « *» al final del texto.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 5     |
| `Checkbox`            | `checkbox.tsx`               | 18 px, borde `border`; marcado, relleno `primary` con «✓» en `primary-foreground`. Va dentro de una fila de 44 px con su texto («activo»).                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 5     |
| `Dialog`              | `dialog.tsx`                 | Formularios cortos sobre una pantalla. Ver «Diálogos». Se monta con `DialogHeader` · `DialogBody` · `DialogFooter` (`DialogBody` es propio): el relleno va en cada parte, no en `DialogContent`, para que el borde de la cabecera llegue a los lados.                                                                                                                                                                                                                                                                                                                                             | 5     |
| `AlertDialog`         | `alert-dialog.tsx`           | Base de `ConfirmDialog`; no se usa directamente en las features. Mismas partes que `Dialog` (`AlertDialogHeader` · `AlertDialogBody` · `AlertDialogFooter`).                                                                                                                                                                                                                                                                                                                                                                                                                                      | 5     |
| `DropdownMenu`        | `dropdown-menu.tsx`          | Menú de sesión. Fondo `surface`, borde `primary`, opciones de 44 px; la resaltada, `accent`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 5     |
| `Sonner` (`Toaster`)  | `sonner.tsx`                 | Avisos. Ver «Avisos».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 5     |
| `Table`               | `table.tsx`                  | `<table>` de verdad. Cabecera de 32 px en 12 px `muted-foreground`; filas de 44 px separadas por un borde punteado `border` (la última sin él); celdas con 12 px de relleno lateral. Va dentro de una caja con borde `border` y `overflow-x: auto`, con un ancho mínimo por tabla para que en pantallas estrechas se deslice en vez de apretarse.                                                                                                                                                                                                                                                 | 8     |
| `ToggleGroup`         | `toggle-group.tsx`           | Botones `outline` y el elegido con relleno `primary`. Filtro de préstamo «todos · prestados · disponibles» (9) y valoración 1–5 + «sin valorar» con borde discontinuo (14).                                                                                                                                                                                                                                                                                                                                                                                                                       | 9     |
| `Popover` + `Command` | `popover.tsx`, `command.tsx` | Base de `Combobox`: lista con borde `primary`, opción resaltada en `accent`, «sin coincidencias para «X»» en `muted-foreground`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 11    |

No se usa el `Select` de shadcn (ver `NativeSelect`).

#### Añadir un componente de shadcn

1. Desde `apps/web`: `pnpm dlx shadcn@latest add <componente>` (shadcn no se instala como dependencia).
2. Retocarlo:
   - fuera los anillos de foco (`focus-visible:ring-*`, `ring-offset-*`): el foco lo pone la capa base;
   - fuera las animaciones (`animate-in`, `fade-*`, `zoom-*`, `slide-*`, `data-[state=…]:animate-*`) y las transiciones;
   - fuera las esquinas redondeadas (`rounded-*`) y las sombras;
   - los iconos de `lucide-react`, por su glifo (un botón que solo tiene un glifo lleva `aria-label`);
   - alto mínimo de 44 px en todo lo pulsable;
   - colores y variantes, según las tablas de esta guía.
3. `cn` se importa de `@/lib/utils`: con el estilo de `components.json`, shadcn lo importa del paquete `cn` y lo añade al `package.json`.
4. Quitar del `package.json` lo que haya añadido y no se use (`cn`, `lucide-react`, `tw-animate-css`, `next-themes`…); después, `pnpm install` y `docker compose up -d --build -V`.
5. Añadir su sección a `/muestrario` (`features/showcase/components/showcase-page.tsx`).

### Nativo con estilo

| componente     | archivo                           | notas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | tarea |
| -------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `NativeSelect` | `components/ui/native-select.tsx` | Un `<select>` con el aspecto de `Input` (relleno derecho 36 px para la flecha). **Mejora progresiva**, en este orden: primero `appearance: none` con la flecha dibujada (dos `linear-gradient` en `muted-foreground`, como en el canvas); después `appearance: base-select` en el `select` y en `::picker(select)`, con la lista en `surface`, borde `primary` y opciones de 44 px. El navegador que no entiende `base-select` ignora esa línea y se queda con el select nativo con nuestro estilo, sin código extra. Siempre con `<label>` y `name`. Filtros de autor, género y saga (9), rol del usuario (16). | 5     |
| fecha          | `Input type="date"`               | El selector del sistema: muestra el formato local, en el móvil abre el selector nativo y su `value` ya es `AAAA-MM-DD`, como espera la API. Sale oscuro por `color-scheme: dark`. Préstamos (13), lecturas (14).                                                                                                                                                                                                                                                                                                                                                                                                 | 13    |

`appearance: base-select` es una **excepción documentada** a la regla de navegadores del `CLAUDE.md` raíz (aún no está en todos): se usa porque degrada sola al select nativo. Donde se soporta, la lista deja de ser la nativa del sistema también en el móvil.

### Maquetación propia (`src/components/layout/`)

| componente   | archivo           | notas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | tarea |
| ------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `Panel`      | `panel.tsx`       | Sección con borde `border` y fondo `surface-muted`; cabecera de 12 px en `muted-foreground` con el título (`h2`) a la izquierda y un dato a la derecha (un contador, «prestado»), separada por un borde. Variantes: `warning` (borde `warning` y dato en `warning`; préstamo activo) y `active` (borde `primary`, fondo `surface`; el formulario principal de la pantalla: login, libro, editar usuario). El cuerpo no lleva relleno: lo pone quien lo usa (12–16 px; las tablas, pegadas al borde). | 5     |
| `PageHeader` | `page-header.tsx` | Título de página (`h1` VT323) a la izquierda y acciones a la derecha («+ nuevo libro»; «editar», «borrar»), con `flex-wrap`. Bajo el título, una línea opcional de contexto (en la ficha: autores · saga · año).                                                                                                                                                                                                                                                                                     | 5     |
| `AuthLayout` | `auth-layout.tsx` | Contenido centrado de 520 px como máximo: Lavi con su bocadillo, título, formulario. `StatusBar` con «-- LOGIN --».                                                                                                                                                                                                                                                                                                                                                                                  | 6     |
| `AppShell`   | `app-shell.tsx`   | `TopNav` arriba, el `<main>` que crece y `StatusBar` abajo. Presentacional: usuario, modo y logout por props (los pone el layout de `/gestion`). Las páginas pintan dentro un `div` con su relleno. | 7     |
| `TopNav`     | `top-nav.tsx`     | Barra `primary` con texto `primary-foreground`: marca «[jarvis]» en 700, pestañas estilo tmux (`1:libros`, `2:catálogo`, `3:lecturas`, `4:usuarios` solo con `users:manage`; numeradas entre las visibles) y, a la derecha, el botón «sesión: X ▾» con borde `primary-foreground` que abre el `DropdownMenu` («mi cuenta» con `account:edit`, «salir»). La pestaña actual (también en sus subrutas) lleva «*» (`1:libros*`; el «*» con `aria-hidden`, su nombre accesible es «1:libros»), fondo `primary-foreground`, texto `strong` en 700 y `aria-current="page"`. Sobre la barra, el contorno de foco va en `primary-foreground` (en `primary` sobre la pestaña actual) y por dentro en las pestañas, que se desplazan. | 7     |
| `StatusBar`  | `status-bar.tsx`  | Pie con borde superior, 12 px en `muted-foreground`: el modo en mayúsculas («-- LIBROS --», en `strong` y 700), «solo lectura» si el rol no puede `library:write` y, a la derecha, «usuario · rol» (`roleLabels`: «Luis · adulto»). En el móvil, solo el modo; sin `user` (`AuthLayout`), también. No anuncia atajos (tarea 17). | 6 y 7 |
| `Sidebar`    | `sidebar.tsx`     | `Sidebar` (`aside` con `aria-label`): lateral de 260 px con borde derecho y relleno 20 px; arriba, la ruta en 12 px («~/libros · filtros»); en el móvil, arriba y con borde inferior. Contiene filtros (libros) o un `SidebarNav` (`nav` con `aria-label`; en el móvil, una fila que se desliza) de `SidebarLink`: un `li` con un enlace de 44 px y contador (`count`) a la derecha; el actual con relleno `primary`, «▸» delante y `aria-current="page"`. `SidebarLink` sale de `createLink` y conserva `to`/`params`/`search` tipados. | 7     |

### Propios compartidos (`src/components/`)

| componente        | archivo                | notas                                                                                                                                                                                                                   | tarea |
| ----------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `LaviSprite`      | `lavi-sprite.tsx`      | SVG de píxeles (`shape-rendering: crispEdges`, `role="img"`, `aria-label="Lavi, la mascota"`) con sus colores dentro, balanceo y, opcional, un bocadillo (borde `border`, fondo `surface`) con el texto que se le pase. | 5     |
| `RouteError`      | `route-error.tsx`      | `errorComponent` compartido (ver «Error de ruta» y `datos.md`).                                                                                                                                                         | 6     |
| `SearchBox`       | `search-box.tsx`       | Caja `surface` con borde `border`: etiqueta «buscar ›» en `primary` y 700 y un `input type="search"` sin borde. En el móvil la etiqueta se queda en «›» (con `aria-label`).                                             | 8     |
| `Pagination`      | `pagination.tsx`       | `nav aria-label="Páginas"`: «‹ anterior», números de `pageItems` (`lib/pagination.ts`; el actual con relleno `primary`, `aria-current="page"` y sin enlace; «…» en los huecos), «siguiente ›»; a la derecha, «51–100 de 138». Cada página es un `<Link to=".">` que conserva el resto de la URL (cambiar de página es navegar). En los extremos, «anterior» y «siguiente» son texto `muted-foreground`, no enlace. Con una página, solo el rango; con 0, nada. En el móvil, «‹ · actual · ›» (los textos siguen en el nombre accesible, `sr-only`). | 8     |
| `EmptyState`      | `empty-state.tsx`      | Nota con borde discontinuo `border`; su acción de enlace, `EmptyStateLink` (`createLink`, en `primary` y subrayado). Ver «Estado vacío».                                                                                                                                                                | 8     |
| `ConfirmDialog`   | `confirm-dialog.tsx`   | Sobre `AlertDialog`. Ver «Confirmaciones».                                                                                                                                                                              | 8     |
| `FilterChip`      | `filter-chip.tsx`      | Borde `primary`, 12 px, texto `strong` y una × de 32 px en `primary` con `aria-label` («Quitar género»). Filtros activos del listado (9) y valores elegidos del `Combobox` (11).                                        | 9     |
| `Tag`             | `tag.tsx`              | Etiqueta sin acción: borde `border`, 12 px. Géneros en la ficha.                                                                                                                                                        | 10    |
| `BackLink`        | `back-link.tsx`        | Enlace de 12 px con 10 px de relleno vertical: «‹ volver a ~/libros» (en el móvil, «‹ ~/libros»).                                                                                                                       | 10    |
| `Rating`          | `rating.tsx`           | «★★★★☆» con `aria-label="4 de 5"`; sin valoración, «—» en `muted-foreground`.                                                                                                                                           | 10    |
| `DescriptionList` | `description-list.tsx` | `<dl>` en rejilla de dos columnas (120 px y el resto; 96 px en el móvil): término en `muted-foreground`, valor en `strong`; vacío, «—».                                                                                 | 10    |
| `Combobox`        | `combobox.tsx`         | Uno o varios valores, búsqueda en el servidor y opción «+ crear autor «X» ⏎». Caja como `Input` con los elegidos como `FilterChip` dentro; borde `primary` al abrir.                                                    | 11    |

## Patrones

### Diálogos

`Dialog`, para formularios cortos sobre una pantalla (prestar, devolver, corregir un préstamo, registrar o editar una lectura).

- Caja `surface` con borde `primary` y el halo (`box-shadow: 0 0 0 6px` en `background` al 60 %) sobre un fondo oscurecido; ancho máximo `max-w-md`. En el móvil, a todo el ancho.
- Cabecera con el título (`h2`, «verbo «Libro»»: «prestar «Fundación e Imperio»», «registrar lectura · «Fundación»») y la × (`aria-label="Cerrar"`). La × y Esc cierran; el foco empieza en el primer campo y vuelve al botón que lo abrió (lo hace Radix).
- Pie con la acción principal primero («prestar ⏎», en `default`) y «cancelar» después (`outline`).
- Los errores, como en cualquier formulario (ver «Errores en formularios»).

### Confirmaciones

`ConfirmDialog`, **solo para borrar** (libro, autor, préstamo, lectura…).

- Borde `destructive`; sin ×.
- Título «¿borrar «X»?». Cuerpo con las consecuencias, con números cuando se conocen («Se borrarán también sus **2 préstamos** y sus **3 lecturas**.», cifras en `strong») y «No se puede deshacer.».
- Botones «borrar» (`destructive`) y «cancelar ⎋» (`outline`). El foco empieza en «cancelar»: un Intro sin pensar no borra nada.

### Avisos

Sonner, abajo a la derecha; desaparecen solos.

- Caja `surface` con borde `border` (`destructive` en los de error), una etiqueta en 700 y el texto: `ok` en `primary` para el éxito, `error` en `destructive` para el fallo. **Sin código HTTP.**
- Éxito: frase corta en pasado («Libro guardado», «Autor «Ursula K. Le Guin» creado»).
- Error: `toast.error(errorMessage(error))`, nada más.
- Cuándo sale cada uno (y que un `401` no da aviso, sino que lleva al login) lo decide `datos.md`.

### Errores en formularios

Cómo se recogen: `formularios.md`. Cómo se ven:

- **El de un campo:** debajo del campo, 12 px en `destructive`; el campo con borde `destructive`, `aria-invalid="true"` y `aria-describedby` apuntando al mensaje.
- **El de la API** (`400`/`409`, `root.server`): una caja `role="alert"` con borde y texto `destructive` (relleno `8px 12px`) justo encima de los botones. Solo el `message`, sin código.
- **El del login:** igual, dentro del formulario («Email o contraseña incorrectos»).
- No hay contador de errores al pie («1 campo con errores»): al enviar, react-hook-form lleva el foco al primer campo con error.

### Error de ruta

`RouteError`: un `Panel` con el mensaje de `errorMessage(error)` y un botón «reintentar» (`outline`).

### Carga

- Texto «cargando…» en `muted-foreground`. Sin esqueletos ni spinners.
- Al enviar, el botón se deshabilita y su texto pasa a gerundio («guardando…», «prestando…»).

### Estado vacío

`EmptyState`, nota con borde discontinuo. Distingue dos casos:

- **Aún no hay nada:** «Aún no hay libros.» y, si el rol puede, la acción de crear (`Button` `create`).
- **Ningún resultado con estos filtros:** «Ningún libro cumple estos filtros.» y el enlace «quitar filtros» (`EmptyStateLink`).

### Solo lectura

- Las acciones que el rol no puede hacer se **ocultan** (`can(role, action)`), no se deshabilitan.
- El menú de sesión del invitado solo tiene «salir» (sin «mi cuenta»).
- La `StatusBar` dice «solo lectura» (`!can(role, 'library:write')`): así el invitado sabe por qué no ve botones.

### Edición en la fila

En el catálogo (renombrar) y al elegir un usuario para editarlo:

- La fila pasa a fondo `surface` con contorno `primary` de 1 px.
- Renombrar: la fila se cambia por etiqueta «renombrar», el campo, «guardar ⏎» y «cancelar». Esc cancela. El error del campo, debajo, como en cualquier formulario. El de la API (`409`, nombre repetido; va a `root.server`) también va debajo de la fila, en la caja `role="alert"`: en la fila el botón está al lado del campo y no hay sitio encima.
- Un `409` al borrar (el autor tiene libros) sale como aviso, no dentro de la fila.
- Crear en el catálogo: un campo con borde discontinuo («+ nuevo autor…», con etiqueta oculta) y «crear ⏎» al lado.

### Móvil

Un único punto de corte, `md` (768 px). Por debajo:

- El relleno de página baja a 16 px y los títulos a 32/40 px.
- El `TopNav` va en dos filas: marca y «X ▾» (sin «sesión:»); debajo, separadas por un borde `nav-divider`, las pestañas con desplazamiento horizontal (`white-space: nowrap`).
- El `Sidebar` pasa arriba. Los filtros del listado de libros quedan tras un botón «filtros (n) ▾» (`aria-expanded`), con n = filtros activos, que los despliega en el sitio; los chips de filtros activos siguen a la vista. La navegación de catálogo y lecturas, como una fila de enlaces.
- Las tablas de listado se deslizan en horizontal con la pista «desliza la tabla →» junto al contador; la columna de acciones («editar») se quita y se edita desde la ficha. Excepción: el catálogo conserva su columna de acciones («renombrar», «borrar»), porque no tiene ficha desde la que editar.
- En la ficha, las tablas (historial de préstamos, lecturas de la casa) pasan a lista: una entrada por fila con el nombre y el estado arriba, las fechas en 12 px y las acciones debajo.
- Los botones de acción de la ficha y de los paneles, en rejilla de dos columnas.
- La `StatusBar` solo muestra el modo.

### Textos

- Minúscula en etiquetas, botones, pestañas y títulos de panel. La excepción es el modo de la `StatusBar` («-- LIBROS --»).
- Tuteo. Comillas «».
- Títulos de página como rutas (`~/libros/nuevo`, `~/mi-cuenta`).
- Fechas `dd/mm/aaaa` con `Intl.DateTimeFormat('es-ES')`; las relativas («hace 14 días»), con `Intl.RelativeTimeFormat('es')`.
- «—» para lo vacío.
- Campo obligatorio con « *» en la etiqueta.

### Accesibilidad

- Botones y enlaces de verdad: un `<Link>` para navegar, un `<button>` para actuar.
- `aria-current="page"` en la navegación (pestañas, subsecciones, página actual); `aria-pressed` en los conmutadores, o `role="radio"` + `aria-checked` en un `ToggleGroup` `type="single"` (lo pone Radix).
- Foco visible siempre (ver «Bordes, foco y movimiento»).
- 44 px en todo lo pulsable.
- Contraste según la tabla de tokens.
- Cada `<nav>` y `<aside>` con `aria-label` («Secciones», «Filtros», «Páginas»).

## Vistas del canvas y sus tareas

| vista                                                                                           | tareas                                              |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [Login](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Main)                        | 6                                                   |
| [Libros · listado](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Libros)           | 7 (shell), 9                                        |
| [Libro · ficha](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Libro-ficha)         | 10, 13, 14                                          |
| [Libro · alta y edición](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Libro-form) | 11, 12                                              |
| [Diálogos, menú y avisos](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Dialogos)  | 5 (avisos), 7 (menú), 8 y 10 (confirmación), 13, 14 |
| [Catálogo](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Catalogo)                 | 8                                                   |
| [Mis lecturas](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Lecturas)             | 14                                                  |
| [Mi cuenta](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Cuenta)                  | 15                                                  |
| [Usuarios](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Usuarios)                 | 16                                                  |
| [Móvil · libros](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Movil-Libros)       | 9                                                   |
| [Móvil · ficha](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-Movil-Ficha)         | 10                                                  |

## Diferencias con el canvas

- **Fuentes con `@fontsource`**, no desde Google Fonts: se sirven con la web y no dependen de un tercero.
- **Fechas con `<input type="date">`**, no campos de texto con `dd/mm/aaaa`: selector del sistema y valor listo para la API.
- **Avisos sin código HTTP** (`ok` / `error` y el texto), y **sin aviso de `401`**: lleva al login (`datos.md`).
- **Texto del `503`:** «Jarvis no responde, prueba en un momento» (el de `errorMessage`), no «La base de datos no responde…». Va como cualquier error, en `destructive`, no en `warning`.
- **Errores de la API en formularios y en el login, sin código** («error 400 · …» → solo el `message`).
- **El `409` al borrar en el catálogo sale como aviso**, no dentro de la fila.
- **Sin contador «1 campo con errores»** en el pie del formulario: el foco va al primer campo con error.
- **`<table>` de verdad** en vez de `div role="table"`: la semántica sale gratis.
- **Foco visible** (contorno `primary`), que el canvas no dibuja.
- Tonos ajustados por contraste: ninguno, todos los pares pasan.
