# Cómo está hecha la web

Para entender la web de gestión de un tirón: qué piezas tiene, cómo viajan una navegación y un clic hasta la API y de vuelta, y por qué está organizada así. Las convenciones para programar en ella están en `apps/web/CLAUDE.md` y sus guías (`apps/web/docs/`); cómo está hecha la API, en [`backend.md`](backend.md).

## Las piezas

```
navegador ── http://localhost:5173 ── web (Vite + React)
                                        │  /api/*  → proxy: quita /api
                                        ▼
                                      api (Fastify), puerto 3000 ── postgres

packages/schemas     esquemas Zod: tipos y validación, los mismos que usa la API
packages/api-client  fetch tipado con esos esquemas; lo usan la web y (fase 3) el asistente
```

El navegador solo habla con la web: lo que empieza por `/api` lo reenvía el servidor de Vite a la API quitando el prefijo (`/api/books` → `http://api:3000/books`). En producción (fase 4) lo hará Caddy; la forma es la misma.

- **React + Vite:** lo que ya conoces. Vite sirve el código en desarrollo y además hace de proxy.
- **TanStack Router:** rutas por ficheros (`src/routes/`) con tipos de punta a punta: un `<Link>` a una ruta que no existe, o con un parámetro que falta, no compila. Valida los search params y pide los datos de una ruta antes de pintarla (`loader`).
- **TanStack Query:** la caché de los datos del servidor. Sabe qué se ha pedido, cuándo se ha quedado viejo y qué hay que volver a pedir. Sustituye al `useEffect` + `fetch` + `useState` de toda la vida.
- **react-hook-form:** estado y validación de los formularios, con el esquema Zod derivado de `@jarvis/schemas`.
- **Tailwind + shadcn/ui:** estilos con clases y componentes accesibles que se copian al proyecto (`src/components/ui/`) y se retocan, en vez de una librería que se instala y no se toca. El aspecto está en [`apps/web/docs/diseno.md`](../apps/web/docs/diseno.md) (ver «El aspecto»).
- **Sonner:** los avisos (`toast.success('Libro creado')`).
- **MSW** (solo tests): intercepta las peticiones `fetch` y responde lo que le diga el test.

## Arranque

`main.tsx`, en este orden:

1. Importa `lib/zod.ts` lo primero: pone Zod en español (`z.config(z.locales.es())`) antes de que se use ningún esquema.
2. Crea el `queryClient` (`createQueryClient` de `lib/query-client.ts`), con los valores por defecto y la vía única de errores: le pasa `onUnauthorized`, lo que hay que hacer ante un `401` (vaciar la caché e ir al login). Es `() => redirectToLogin(router)` (de `router.tsx`): el `router` se crea en el paso siguiente, pero la función solo lo lee cuando llega un `401`, y para entonces ya existe. Así se rompe la dependencia circular (el `queryClient` necesita el router y el router necesita el `queryClient`).
3. Crea el `router` (`router.tsx`) con el `queryClient` en su **contexto**: así cualquier `loader` o `beforeLoad` puede pedir datos a la caché sin importarla.
4. Monta los providers (Query y Router). El `<Toaster>` de los avisos no va aquí, sino en la ruta raíz (`routes/__root.tsx`): los tests montan el router entero con `renderRoute()`, no `main.tsx`, y así ven los avisos sin preparar nada.

Los imports entre carpetas de `src/` usan el alias `@/` (`@/lib/api` en vez de `../../lib/api`): lo definen los `paths` de `tsconfig.app.json` y Vite los lee de ahí (`resolve.tsconfigPaths`), así que TypeScript y el empaquetador lo resuelven igual; si solo lo supiera uno, compilaría pero fallaría al ejecutar (o al revés).

## Viaje de una navegación

Ejemplo: en el listado, pasas el ratón por un libro y luego haces clic.

1. **Preload.** El router tiene `defaultPreload: 'intent'`: al pasar el ratón por el `<Link>` ya ejecuta el `loader` de la ficha, antes del clic.
2. **`loader`** (`routes/gestion/libros/$bookId/index.tsx`): `ensureQueryData(bookQueries.detail(bookId))`. Si la caché ya tiene ese libro, lo usa sin esperar (si tiene más de 30 s, se refresca en segundo plano al pintar); si no, llama a la `queryFn`.
3. **api-client** (`api.books.get(id)`): `fetch('/api/books/…')`. Es el mismo origen, así que el navegador manda la cookie de sesión.
4. **Proxy.** Vite quita `/api` y lo reenvía a la API, que hace su propio viaje (ver `backend.md`) y responde `200` con el libro.
5. **Caché.** Query guarda la respuesta con la clave `['books', 'detail', id]`.
6. **Pintar.** Al hacer clic, el componente lee con `useSuspenseQuery(bookQueries.detail(bookId))`, con las mismas opciones que el loader: los datos ya están ahí y se pinta a la primera.
7. **Si algo falla:** un `404` hace que el loader lance `notFound()` y la ruta pinta «no existe»; los demás errores van al `errorComponent` de la ruta, con un botón «reintentar».

**Frente a `useEffect` + `fetch` al montar:** ahí la petición sale cuando el componente ya está en pantalla (después del clic, nunca antes), cada componente gestiona su `isLoading`/`error`, y si un hijo necesita otro dato, su petición sale cuando el padre termina: peticiones en cascada. Con el loader, las peticiones de una ruta salen a la vez (`Promise.all`) antes de pintar, y la carga y el error se resuelven una vez, en la ruta.

Los listados funcionan igual, con un paso más: los filtros están en la URL (`/gestion/libros?authorId=…&page=2`), el router los valida con un esquema Zod y `toBookListQuery` los convierte en la query de la API (`page` → `limit`/`offset`), que forma parte de la clave.

## Viaje de un clic

Ejemplo: un adulto presta un libro desde su ficha.

1. **Formulario.** react-hook-form valida con el esquema de formulario (derivado de `@jarvis/schemas` en `features/loans/`): si falta el nombre de quien se lo lleva, el error sale bajo el campo y no se envía nada.
2. **Mutación.** `onSubmit` llama a `useCreateLoan().mutateAsync(…)`, que usa `api.loans.create(bookId, body)`. El botón queda deshabilitado mientras dura el envío.
3. **Petición.** `POST /api/books/:id/loans` con la cookie (mismo origen); el proxy quita `/api` y la API responde `201` con el préstamo.
4. **Invalidar.** En `onSuccess`, la mutación invalida `loans` y `books`: todas las consultas cuya clave empieza por uno de ellos pasan a viejas, y las que están en pantalla (la ficha, y el listado si está montado) se vuelven a pedir. La mutación no termina hasta que llegan, así el botón no se libera antes de que cambie la pantalla.
5. **Aviso.** `toast.success(…)` y se cierra el diálogo. La ficha ya muestra «prestado».

**Variantes:**

- **`409` (alguien lo prestó un momento antes):** el formulario lo recoge y pinta el `message` de la API («El libro ya está prestado») encima del botón de enviar. Esta mutación lleva `meta: { handlesErrors: true }` para que la vía global no saque además un aviso.
- **`401` (cerraste sesión en otra pestaña):** el `onError` del `MutationCache` lo ve y llama a `onUnauthorized`: vacía la caché y navega a `/login?redirect=/gestion/libros/…`. Al volver a entrar, el login te devuelve a la ficha. Ningún componente tiene código para esto.
- **`503` (la API no responde):** aviso «Jarvis no responde, prueba en un momento». Las mutaciones no se reintentan solas (podrían aplicarse dos veces); las consultas sí, hasta 2 veces.

## Cada estado en su sitio

| Estado                                            | Dónde vive                                 |
| ------------------------------------------------- | ------------------------------------------ |
| Datos del servidor                                | TanStack Query                             |
| Sesión (quién soy)                                | La consulta `['session']` (`useSession()`) |
| Filtros, página, pestaña, recurso abierto         | URL (search params / params)               |
| Formularios                                       | react-hook-form                            |
| Interfaz local (diálogo abierto, fila en edición) | `useState`                                 |
| Avisos                                            | Sonner (`toast`)                           |

**Por qué no hay Redux ni Zustand.** Casi todo lo que en una app de React se suele meter en un store global son, en realidad, datos del servidor: una copia de lo que hay en la API. Si esa copia vive en un store, hay dos fuentes de verdad (la API y el store) y eres tú quien tiene que acordarse de actualizar el store tras cada cambio. TanStack Query ya es esa caché, y sabe cuándo está vieja. Lo que queda del lado del cliente es poco y local (un diálogo abierto), o cabe en la URL (filtros, página), donde además se comparte con un enlace, sobrevive a recargar y funciona con atrás/adelante.

Por eso la sesión tampoco se copia a un contexto de React: es una consulta más (`GET /auth/me`), y un cambio de nombre se ve en toda la web con solo invalidarla.

Tendría sentido un store si aparece estado del cliente compartido entre partes lejanas de la interfaz que no sea del servidor ni quepa en la URL. Candidatos: el chat (fase 3) y la voz (fase 6).

## El aspecto

- **Consola.** Monoespaciada, bordes finos, sin esquinas ni sombras, títulos como rutas (`~/libros`): una web de casa sin pretensiones, que se reconoce a primera vista y es fácil de mantener coherente.
- **Tokens.** Los colores tienen nombre (`primary`, `muted-foreground`) y se definen una vez en `index.css`; los componentes usan la clase (`bg-primary`), nunca el hex. Cambiar un tono es cambiar una línea. Los nombres son los de shadcn para que sus componentes tomen el tema sin retocar sus clases.
- **Glifos en vez de iconos** (`× ▾ ‹ › ⏎ ★`): van con la estética y ahorran una librería.
- **Mejora progresiva.** El `<select>` se estila primero con lo que entiende cualquier navegador (`appearance: none` y una flecha dibujada) y después con `appearance: base-select`, que deja estilar también la lista. El navegador que aún no lo soporta ignora esa línea y se queda con lo anterior: no hace falta código para él.

## Por qué está organizada así

- **Mismo origen con proxy.** El navegador cree que la web y la API son el mismo sitio. Sin CORS (que habría que configurar en la API y suma una petición `OPTIONS` previa a muchas peticiones), y la cookie `SameSite=Lax` viaja sin más. Desarrollo y producción tienen la misma forma.
- **api-client escrito a mano, no generado desde OpenAPI.** Es un `fetch` fino tipado con `@jarvis/schemas`. Generarlo del OpenAPI añadiría una segunda fuente de verdad de los tipos (y un paso de generación); los esquemas ya están en TypeScript. Se reutiliza en el asistente (fase 3), con `Bearer` en vez de cookie.
- **Tipos y validación desde `@jarvis/schemas`.** Las respuestas llegan tipadas y los formularios derivan su esquema de los de la API: si la API cambia una regla (una longitud, un formato), la web la hereda.
- **Features como los módulos de la API.** `features/books/` junta consultas, mutaciones, componentes y esquemas de formulario de los libros: todo lo de un tema, junto.
- **Rutas finas.** El archivo de ruta solo dice qué URL es, qué search params acepta, qué datos pide y qué página pinta; la lógica vive en la feature. Mirando `src/routes/` se ve el mapa de la web.
- **Filtros en la URL.** Ver «Cada estado en su sitio». Los nombres de los search params son los de la API (`q`, `authorId`…) y los valores mal escritos caen en el valor por defecto en vez de romper la página.
- **Invalidar por recurso, sin actualizaciones optimistas.** Las claves empiezan por el recurso (`['books', …]`) y cada mutación invalida el suyo y los que muestran sus datos (tabla en `apps/web/docs/datos.md`). Es más grueso que tocar la caché a mano, pero con los datos de una casa pedir algo de más no se nota, y nunca queda una pantalla desfasada por olvidar una clave. Las actualizaciones optimistas (pintar el cambio antes de que responda la API) ahorran milisegundos a cambio de deshacerlas si falla.
- **Errores por una sola vía.** Qué hacer con cada código se decide en un sitio (`QueryCache`/`MutationCache` + `lib/errors.ts`), no en cada componente: `401` al login, `403`/`500` a la página de error o a un aviso, `400`/`409` en el formulario o en un aviso. Lo que se sale de la norma lo declara con `meta` (el login, donde un `401` son credenciales malas). Y se reintenta solo lo que puede arreglarse solo (`503`, red): por defecto Query reintenta cualquier error, también un `404`.
- **Permisos en la interfaz, solo cosméticos.** `can(role, action)` oculta lo que tu rol no puede hacer, para no ofrecer botones que fallarían. Quien decide de verdad es la API: aunque alguien fuerce la petición, recibe un `403`.
- **MSW en los tests.** Interceptar en la red, en vez de simular el api-client o Query, hace que el test recorra el mismo camino que en el navegador (cliente, caché, router); solo cambia quién responde.

## Conceptos

Se completa al cerrar la fase 2 con los conceptos de cada tarea (como en `backend.md`).
