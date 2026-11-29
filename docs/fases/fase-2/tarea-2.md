# Tarea 2 — Guía de diseño

| Campo  | Valor                       |
| ------ | --------------------------- |
| Estado | terminada                   |
| Tamaño | normal                      |
| Fase   | 2                           |
| Plan   | `docs/fases/fase-2-plan.md` |

## Objetivo

Pasar el canvas [«Jarvis — vistas de la fase 2»](https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D) a `apps/web/docs/diseno.md`: tokens, inventario de componentes con su origen y patrones de interfaz. Desde aquí las tareas 5–16 programan el aspecto leyendo la guía, no el canvas. Sin código.

## Decisiones

- **`diseno.md` manda sobre el canvas.** El canvas queda como referencia visual y no se retoca; la guía tiene una sección corta «Diferencias con el canvas». Así no hay dos sitios que mantener.
- **Los nombres de los colores son los de shadcn** (`background`, `foreground`, `primary`, `muted-foreground`, `border`, `destructive`…), más los propios que falten (`strong`, `warning`, `surface-muted`). Así los componentes de shadcn toman el tema sin retocar sus clases.
- **Fechas con `<input type="date">` nativo** (con `color-scheme: dark`): muestra el formato local, abre el selector del sistema en el móvil y su valor ya es `AAAA-MM-DD`, como espera la API.
- **Desplegables con `<select>` nativo y `appearance: base-select`**, por decisión expresa aunque aún no esté en todos los navegadores. Es una excepción documentada a la regla de navegadores del `CLAUDE.md` raíz. Funciona como **mejora progresiva**: primero `appearance: none` con la flecha dibujada y luego `appearance: base-select`, así que donde no se soporta queda el select nativo con nuestro estilo, sin código extra. Componente propio, no el Select de shadcn.
- **Glifos de texto, sin librería de iconos** (`× ▾ ‹ › ⏎ ⎋ ★ ▸ ✓`): encajan con la estética de consola. No se instala `lucide-react`; en los componentes de shadcn que traigan un icono se cambia por su glifo. Un botón que solo tiene un glifo lleva `aria-label`.
- **Avisos con etiqueta por tipo (`ok` / `error`), sin código HTTP:** se mantiene `toast.error(errorMessage(error))` tal y como lo fijan `datos.md` y `formularios.md`. Lo mismo en los errores de formulario: solo el `message`.
- **Textos de error de `datos.md`, no los del canvas:** el `503` dice «Jarvis no responde, prueba en un momento» y el `401` no muestra aviso (lleva al login, según `datos.md`).
- **`StatusBar`: modo + «solo lectura» (invitado) + «usuario · rol».** La regla del plan es no anunciar atajos que aún no funcionan; lo demás ya es verdad hoy y al invitado le explica por qué no ve botones.
- **Tablas con `<table>` de verdad** (Table de shadcn retocado) dentro de una caja con desplazamiento, en vez de los `div role="table"` del canvas: la semántica sale gratis.
- **Dialog de shadcn en la tarea 5:** el plan no lo tenía y lo necesitan préstamos y lecturas (13 y 14); el Select de shadcn sale de la lista (se usa el nativo).

## Especificación

Todo en español, con el estilo de las guías que ya existen en `apps/web/docs/` (empieza con «Léela si…», frases cortas, el porqué en una línea, nombres de archivo y de componente concretos). Lo que aún no existe se escribe en presente, como convención a seguir, anotando en qué tarea aparece.

Para extraer valores, lee las vistas del canvas con la herramienta Artifact (`action: "read"`, `paths: ["project/<vista>.dc.html", …]`). Para `base-select`, `input type=date`, diálogos y foco, consulta antes la skill `modern-web-guidance`.

### `apps/web/docs/diseno.md`

1. **Cabecera.** «Léela si tocas el aspecto, un componente o un patrón de interfaz (diálogos, avisos, vacío, móvil)». Enlace al canvas y la regla «esta guía manda sobre el canvas».
2. **Principios (5-6 viñetas):** estética de consola (todo en monoespaciada, bordes de 1 px, sin esquinas redondeadas, sin sombras salvo el halo del diálogo), solo tema oscuro, títulos como rutas (`~/libros/nuevo`), textos de interfaz en minúscula, glifos en vez de iconos, y lo que el rol no puede hacer se oculta (enlaza `apps/web/CLAUDE.md`).
3. **Tokens.**
   - **Colores:** tabla con nombre del token, hex, clase de Tailwind de ejemplo y uso. Valores del canvas:

     | token                           | hex       | uso                                                            |
     | ------------------------------- | --------- | -------------------------------------------------------------- |
     | `background`                    | `#13101d` | fondo de página y de campos                                    |
     | `surface` (= `card`, `popover`) | `#1b1630` | paneles, diálogos, buscador, menús, avisos                     |
     | `surface-muted`                 | `#17132a` | panel secundario (resetear contraseña)                         |
     | `foreground`                    | `#ddd3fb` | texto normal                                                   |
     | `strong`                        | `#efe9ff` | títulos, enlaces de fila, datos destacados                     |
     | `muted-foreground`              | `#a195d6` | etiquetas, ayudas, contadores, «—»                             |
     | `border` (= `input`)            | `#3a2f66` | bordes, separadores punteados de tabla                         |
     | `primary` (= `ring`)            | `#b9a6f5` | barra de navegación, botón principal, enlaces, foco, selección |
     | `primary-foreground`            | `#1a1330` | texto sobre `primary`; pestaña actual                          |
     | `nav-divider`                   | `#8f7bdc` | separador de las dos filas del `TopNav` en el móvil            |
     | `destructive`                   | `#ff9db0` | errores, borrar                                                |
     | `warning`                       | `#f2c48d` | «prestado», préstamo activo                                    |

     Calcula y anota el contraste de cada par de texto que se usa (al menos `foreground`, `strong`, `muted-foreground`, `destructive`, `warning` y `primary` sobre `background` y `surface`; `primary-foreground` sobre `primary` y `destructive`). Si alguno no llega a 4.5:1, propón el tono más cercano que pase y anótalo en «Diferencias con el canvas». Los colores de Lavi no son tokens: viven en `LaviSprite`.

   - **Tipografía:** JetBrains Mono (400, 500, 700) para todo y VT323 para títulos, servidas con `@fontsource/jetbrains-mono` y `@fontsource/vt323`. Escala: cuerpo 14 px / 1.6; etiquetas 12 px en `muted-foreground`; leyendas 11 px; títulos VT323 a 44 px (login y ficha), 36 px (resto de páginas), 40 y 32 px en el móvil; `h2` de panel y diálogo a 14 px en `strong`.
   - **Espaciado y tamaños:** escala de Tailwind; huecos habituales (4, 8, 12, 16, 20, 28); relleno de página `20px 28px` (16 px en el móvil); anchos máximos del contenido según la pantalla (formulario de libro 1100, ficha 1200, cuenta 1000, login 520). Alto mínimo de 44 px en todo lo pulsable (botones, campos, filas, opciones del menú); excepción: la × de un chip, de 32 px como mínimo.
   - **Bordes, foco y movimiento:** `--radius: 0`; borde de 1 px (`border`, o `primary` en lo activo o abierto; discontinuo en las acciones de crear y en las notas de estado vacío); foco visible con contorno `primary` de 2 px y separación de 2 px (el canvas no lo dibuja); la única animación es el balanceo de Lavi (`steps(2)`), desactivada con `prefers-reduced-motion`. `color-scheme: dark` en `:root` para que los controles nativos (fecha, select, barras de desplazamiento) salgan oscuros.
4. **Inventario de componentes:** tabla con componente, origen (shadcn retocado · propio · nativo), archivo, variantes o notas y tarea en que llega. Como mínimo:
   - **shadcn retocado:** `Button` (variantes `default` = relleno `primary`; `outline` = borde `border`; `create` = borde discontinuo y texto `primary`, para «+ nuevo…»; `destructive` = relleno `destructive`, solo en confirmaciones; `link` = enlace de tabla, «editar», «borrar»; los de enviar terminan en «⏎») · `Input` · `Textarea` · `Label` · `Checkbox` (con ✓, `accent` `primary`) · `Dialog` · `AlertDialog` · `DropdownMenu` · `Sonner` (5) · `Table` (9) · `ToggleGroup` (filtro de préstamo en la 9, valoración en la 14) · `Popover` + `Command` (combobox, 11).
   - **Nativo con estilo:** `NativeSelect` (`components/ui/native-select.tsx`, 5), con `base-select` según las decisiones · fecha con `Input type="date"`.
   - **Propios de maquetación** (`components/layout/`): `AuthLayout` (6), `AppShell`, `TopNav` (pestañas estilo tmux `1:libros*`; la actual en `primary-foreground` con texto `strong`; botón «sesión: X ▾»), `StatusBar`, `Sidebar` (7), `Panel` (cabecera con título y dato a la derecha; variante `warning` para el préstamo activo), `PageHeader` (título + acciones) (5).
   - **Propios compartidos** (`components/`): `LaviSprite` con bocadillo (5), `SearchBox` («buscar ›»), `FilterChip` (×), `Tag`, `Pagination` («‹ anterior · números · siguiente ›» y «1–20 de 38»), `EmptyState`, `ConfirmDialog` (sobre `AlertDialog`), `RouteError`, `BackLink` («‹ volver a ~/libros»), `Rating` (★ con `aria-label="4 de 5"`), `DescriptionList`; tarea en que llega cada uno (la primera que lo usa) y, si una feature necesita uno propio solo para ella (p. ej. la fila de renombrar del catálogo), va en su `features/<tema>/components/`.
5. **Patrones.** Cada uno en pocas líneas, con el componente que lo resuelve:
   - **Diálogos** (`Dialog`): para formularios cortos sobre una pantalla (préstamo, lectura). Título «verbo «Libro»», × y Esc cierran, el foco vuelve al botón que lo abrió, pie con la acción principal primero y «cancelar» después. En el móvil, a todo el ancho.
   - **Confirmaciones** (`ConfirmDialog`): solo para borrar. Borde `destructive`, título «¿borrar «X»?», consecuencias con números cuando se conocen («se borrarán también sus 2 préstamos y 3 lecturas») y «No se puede deshacer», botones «borrar» (`destructive`) y «cancelar ⎋»; el foco empieza en «cancelar».
   - **Avisos** (Sonner): abajo a la derecha, desaparecen solos; etiqueta `ok` (`primary`) o `error` (`destructive`) y el texto. Éxito en frase corta en pasado («Libro guardado», «Autor «X» creado»); error con `errorMessage(error)`. Cuándo sale cada uno lo decide `datos.md`; enlázala en vez de repetir la tabla.
   - **Errores en formularios:** el del campo, debajo, en `destructive`, con borde `destructive`, `aria-invalid` y `aria-describedby`; el de la API (`400`/`409`) en una caja `role="alert"` encima de los botones; el del login, igual, dentro del formulario. Cómo se recogen: `formularios.md`.
   - **Error de ruta** (`RouteError`): panel con el mensaje y «reintentar».
   - **Carga:** texto «cargando…» en `muted-foreground` (sin esqueletos ni spinners); el botón de enviar se deshabilita y cambia a «guardando…».
   - **Estado vacío** (`EmptyState`): distingue «aún no hay nada» (con la acción de crear si el rol puede) de «ningún resultado con estos filtros» (con «quitar filtros»).
   - **Solo lectura:** se ocultan las acciones (no se deshabilitan), el menú de sesión del invitado solo tiene «salir» y la `StatusBar` dice «solo lectura».
   - **Edición en la fila** (catálogo): la fila pasa a fondo `surface` con contorno `primary`, campo + «guardar ⏎» + «cancelar»; Esc cancela. Un `409` al borrar sale como aviso (no en la fila, como dibuja el canvas).
   - **Móvil:** punto de corte en que el lateral pasa arriba; el `TopNav` en dos filas (marca y sesión; pestañas con desplazamiento horizontal); filtros del lateral tras un botón «filtros (n) ▾»; tablas de listado deslizables con la pista «desliza la tabla →»; en la ficha, las tablas pasan a lista; los botones de acción en rejilla de dos; la `StatusBar` solo con el modo.
   - **Textos:** minúscula en etiquetas, botones y pestañas; tuteo; comillas «»; títulos como rutas; fechas `dd/mm/aaaa` con `Intl.DateTimeFormat('es-ES')` y «hace 14 días» con `Intl.RelativeTimeFormat`; «—» para lo vacío; obligatorio con « *» en la etiqueta.
   - **Accesibilidad:** botones y enlaces de verdad, `aria-current="page"` en la navegación, `aria-pressed` en los conmutadores, foco visible, 44 px, contraste según la tabla de tokens.
6. **Vistas del canvas y sus tareas:** tabla con la vista (enlace `https://claude.ai/artifact/4gHwb4QAfYu4Aq84Cb2N6D#artboard-<archivo sin .dc.html>`) y las tareas que la usan: Login → 6 · Libros · listado → 7 (shell), 9 · Libro · ficha → 10, 13, 14 · Libro · alta y edición → 11, 12 · Diálogos, menú y avisos → 5 (avisos), 7 (menú), 8 y 10 (confirmación), 13, 14 · Catálogo → 8 · Mis lecturas → 14 · Mi cuenta → 15 · Usuarios → 16 · Móvil · libros → 9 · Móvil · ficha → 10.
7. **Diferencias con el canvas:** lista corta de lo que la guía cambia y por qué: fuentes con `@fontsource` en vez de Google Fonts; fechas con `input type=date`; avisos sin código y sin aviso de `401`; texto del `503`; `409` del catálogo como aviso; `<table>` en vez de `div role="table"`; foco visible; tonos ajustados por contraste (si los hay).

### Otros archivos

- **`apps/web/CLAUDE.md`:** quitar «`diseno.md` llega en la tarea 2 de la fase 2»; en «Reglas que valen siempre», junto a «Navegadores modernos», la excepción «(salvo `appearance: base-select`, ver `docs/diseno.md`)»; si el inventario fija archivos nuevos en `components/` que la «Estructura» no menciona, añadirlos.
- **`docs/web.md`:** cambiar «El aspecto se fija en la tarea 2» por un enlace a `apps/web/docs/diseno.md`, y una sección corta «El aspecto» (4-6 líneas, para el usuario): por qué consola, qué son los tokens y por qué con los nombres de shadcn, glifos en vez de iconos, y `base-select` como ejemplo de mejora progresiva.
- **`docs/fases/fase-2-plan.md`:** en la tarea 5, `Select` → `NativeSelect` y añadir `Dialog`; quitar la línea de «Guía de diseño» de la cabecera que dice que «la tarea 2 lo pasa a…» solo si queda redundante (si no, dejarla).

Formatea los `.md` tocados con `pnpm exec prettier --write --ignore-path /dev/null <archivo>`.

## Archivos

- `apps/web/docs/diseno.md` — crear: la guía.
- `apps/web/CLAUDE.md` — modificar: referencia a `diseno.md`, excepción de `base-select` y estructura si cambia.
- `docs/web.md` — modificar: enlace y sección «El aspecto».
- `docs/fases/fase-2-plan.md` — modificar: componentes de la tarea 5.

Guías que aplican (leer antes de escribir): `apps/web/CLAUDE.md`, `apps/web/docs/datos.md` (errores y avisos) y `apps/web/docs/formularios.md` (errores en formularios), para no contradecirlas; `docs/dominio.md` solo para la tabla de permisos si hace falta en «Solo lectura».

## Subtareas

- [x] **2.1 — todo:** `diseno.md` y los retoques de `apps/web/CLAUDE.md`, `docs/web.md` y el plan. Tests: ninguno (documentación).

## Tests

Sin tests (documentación). Lo que comprueba `/jarvis-review`:

- [x] Cada vista del canvas tiene su fila en «Vistas del canvas y sus tareas», con enlace que funciona.
- [x] Cada componente que piden las tareas 5–16 del plan aparece en el inventario con origen, archivo y tarea.
- [x] La tabla de colores tiene el contraste de cada par de texto y todos llegan a 4.5:1 (o la diferencia está anotada).
- [x] Nada contradice `datos.md`, `formularios.md` ni `apps/web/CLAUDE.md` (avisos, errores, permisos, nombres de archivo).
- [x] Las decisiones de esta tarea (fechas nativas, `base-select`, glifos, avisos sin código, `StatusBar`) están en la guía.

## Conceptos nuevos

- **Tokens de diseño:** valores con nombre (`primary`, `muted-foreground`) en vez de colores sueltos; se cambian en un sitio (`@theme` de `index.css`) y los componentes los toman por clase (`bg-primary`).
- **Mejora progresiva:** usar una función nueva de CSS sobre una base que ya funciona; el navegador que no la entiende ignora la línea y se queda con la anterior (`appearance: none` → `appearance: base-select`).

## Fuera de alcance

- Escribir `index.css`, instalar fuentes o ejecutar `shadcn init` — tarea 5.
- Retocar el canvas — `diseno.md` manda y anota las diferencias.
- Atajos de teclado y lo que la `StatusBar` diga de ellos — tarea 17.

## Registro de implementación

### 2.1 — todo

- **Archivos:** `apps/web/docs/diseno.md` (creado), `apps/web/CLAUDE.md`, `docs/web.md`, `docs/fases/fase-2-plan.md` (Prettier cambió además `*Crear «X»*` por `_Crear «X»_` en la tarea 11).
- **Contraste:** todos los pares de texto pasan 4.5:1 (el más bajo, `muted-foreground` sobre `surface`, 6.5), así que no hay tonos ajustados. Anotado aparte: `border` sobre `background` da 1.6:1, por debajo del 3:1 de WCAG para bordes de controles; se acepta como en el canvas y la guía dice cuál sería el ajuste.
- **Desviaciones y añadidos (revisar):**
  - `surface-muted` es el fondo de todo `Panel` (ficha, cuenta, resetear contraseña), no solo del panel secundario: así lo usa el canvas.
  - `Panel` tiene una variante más, `active` (borde `primary`, fondo `surface`), para el formulario principal (login, libro, editar usuario).
  - Alias de shadcn sin color propio (`secondary`, `muted`, `accent`, `card-foreground`…) fijados para la tarea 5.
  - `Table`, `SearchBox`, `Pagination`, `EmptyState` y `ConfirmDialog` llegan en la 8 (catálogo, la primera que los usa), no en la 9; `RouteError` en la 6 (con `errors.ts`).
  - Punto de corte único `md` (768 px); el canvas no fija uno.
  - Sin el contador «1 campo con errores» del formulario de libro (el foco va al primer error); anotado en «Diferencias con el canvas».
  - En el móvil se quita la columna «editar» del listado, como en el canvas.
- **`modern-web-guidance`:** `branded-select-styling` (`base-select` en `select` y `::picker(select)`; donde se soporta, la lista deja de ser la nativa también en el móvil, anotado), `browser-ui-theming` (`color-scheme`, 3:1 en bordes) y `dialog`. Se mantiene el `Dialog` de shadcn (Radix) según la especificación, no `<dialog>` nativo.
- Sin tests (documentación); typecheck y lint sin errores.

### Mejoras de la revisión

- **R1:** `apps/web/docs/diseno.md`, «Edición en la fila»: el error de la API (`409`, nombre repetido, `root.server`) va debajo de la fila en la caja `role="alert"`. R2 y R3 ya estaban aplicadas (`datos.md` dice «confirmación» y el plan solo `PageHeader`).
- Prettier sin cambios pendientes.

## Revisión

Resultado: lista para terminar (quedan dos aclaraciones de redacción y un retoque del plan).

Comprobado: las 11 vistas del canvas tienen su fila y su ancla coincide con `canvas.json`; cada componente que piden las tareas 5–16 está en el inventario con origen, archivo y tarea; los contrastes de la tabla son correctos (recalculados) y todos pasan 4.5:1; las decisiones de la tarea (fechas nativas, `base-select`, glifos, avisos sin código, `StatusBar`) están en la guía; `apps/web/CLAUDE.md`, `docs/web.md` y el plan cumplen lo pedido. Typecheck y lint sin errores; Prettier, sin cambios pendientes.

- [x] **R1 · recomendable · `apps/web/docs/diseno.md:214`** — En «Edición en la fila», renombrar con un nombre repetido da `409` («Ya existe un autor con ese nombre»), que según `formularios.md` va a `root.server` «encima del botón de enviar»; en la fila el botón está al lado del campo y la guía solo dice «el error del campo, debajo» → añadir: «El de la API (`409`, nombre repetido) también va debajo de la fila, en la caja `role="alert"`». Es el error más probable de esa pantalla y la tarea 8 tendría que decidirlo sola. (aceptada)
- [x] **R2 · recomendable · trivial · `apps/web/docs/datos.md:89`** — La tabla dice «`400`/`409` … desde un botón o diálogo: aviso», pero los diálogos de préstamo y lectura son formularios y `formularios.md` y `diseno.md` ponen sus errores en el formulario → cambiar «diálogo» por «confirmación». Se refiere a `ConfirmDialog`; tal como está, las tareas 13 y 14 leerían dos guías que se contradicen. (aceptada)
- [x] **R3 · opcional · trivial · `docs/fases/fase-2-plan.md:43`** — La tarea 5 sigue diciendo «`PageTitle`/`PageHeader`», pero el inventario solo tiene `PageHeader` (el título va dentro) → dejar «`PageHeader`». Evita que la tarea 5 cree un componente que la guía no prevé. (aceptada)

## Cierre

- **Documentado:** la guía `apps/web/docs/diseno.md` (tokens, inventario, patrones, vistas y diferencias con el canvas), con sus referencias en `apps/web/CLAUDE.md` (excepción de `base-select`) y `docs/web.md` («El aspecto»). En `fase-2-plan.md`: componentes de la tarea 5, la decisión de la `StatusBar` (modo, «solo lectura» y «usuario · rol»), que `diseno.md` manda sobre el canvas y una nota sobre en qué tarea llega cada componente.
- **Deuda:** el contraste de `border` sobre `background` (1.6:1) queda en `docs/deuda.md`.
- **Para otras tareas:** la 5 crea `NativeSelect` y `Dialog` (no el `Select` de shadcn) y quita las animaciones de shadcn; la 6 trae `RouteError`; la 8 estrena `Table`, `SearchBox`, `Pagination`, `EmptyState` y `ConfirmDialog`.
