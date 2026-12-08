# Datos: consultas, mutaciones y errores

Léela si pides datos a la API, añades una consulta o una mutación, decides qué invalidar o tocas cómo se muestran los errores. Cómo llegan los datos a una ruta (loader, `useSuspenseQuery`) está en `rutas.md`; los errores dentro de un formulario, en `formularios.md`.

## Cliente de la API

- **Una instancia,** `src/lib/api.ts`: `export const api = createApiClient({ baseUrl: '/api' })`. Sin `token`: el navegador manda la cookie (mismo origen, gracias al proxy).
- **Funciones por recurso con nombres fijos:** `api.<recurso>.list(query)`, `.get(id)`, `.create(body)`, `.update(id, body)`, `.delete(id)`; las acciones, por su nombre (`api.loans.return(id, body)`). La tarea 3 crea las de `auth` y cada tarea añade las de su recurso en `packages/api-client`.
- **Los endpoints anidados van en el recurso hijo,** con el id del padre primero: `POST /books/:id/loans` → `api.loans.create(bookId, body)`, `GET /books/:id/loans` → `api.loans.listByBook(bookId)`, `POST /books/:id/readings` → `api.readings.create(bookId, body)`. Así coinciden con la clave de caché (`['loans', …]`) y con lo que invalida la mutación.
- **Los listados reciben la query de la API** (`BookListQuery`…, el tipo de salida del esquema) con `limit` y `offset` obligatorios: la página los calcula siempre y la clave de caché lleva exactamente lo que se envía.
- Las respuestas ya vienen tipadas desde `@jarvis/schemas`: no anotes tipos a mano.

## Consultas

Cada feature exporta una factoría con `queryOptions` en `features/<tema>/queries.ts`:

```ts
export const bookQueries = {
  all: ['books'] as const,
  list: (query: BookListQuery) =>
    queryOptions({ queryKey: ['books', 'list', query], queryFn: () => api.books.list(query) }),
  detail: (id: string) =>
    queryOptions({ queryKey: ['books', 'detail', id], queryFn: () => api.books.get(id) }),
};
```

- **El primer elemento de la clave es el recurso** en inglés y plural, como en la API: `books`, `authors`, `genres`, `sagas`, `loans`, `readings`, `users`, `session`. Así se invalida todo un recurso con su prefijo.
- **La clave lleva la query de la API** (tras convertir `page` a `limit`/`offset`), no los search params: dos pantallas con los mismos filtros comparten caché.
- **Las mismas opciones** sirven al loader (`ensureQueryData`), a `useSuspenseQuery` y a `useQuery`.
- **La sesión:** `sessionQuery = queryOptions({ queryKey: ['session'], queryFn: api.auth.me, meta: { handles401: true } })` en `features/session/queries.ts`, y `useSession()` la lee.
- **El catálogo, genérico por tipo** (excepción a `<recurso>Queries` y `use<Verbo><Recurso>`): autores, géneros y sagas solo tienen `id` y `name`, así que `features/catalog/queries.ts` tiene `catalogQueries.list(kind, query)` y `useCreateCatalogItem(kind)`, `useRenameCatalogItem(kind)` y `useDeleteCatalogItem(kind)`, con `kind` = `'authors' | 'genres' | 'sagas'`. La clave sigue empezando por el recurso (`['authors', 'list', query]`): la tabla de invalidación vale tal cual. Su `queryFn` **normaliza la respuesta** a `{ items, total }` para que la pantalla (y la combobox de la tarea 11) no distinga el recurso; el coste es que esa caché ya no es la respuesta tal cual.
- **Recuentos sin endpoint propio:** la página más pequeña (`{ limit: 1, offset: 0 }`) y se lee `total` (contadores del lateral del catálogo). Como su clave empieza por el recurso, crear o borrar la invalida sin código extra.

## Valores por defecto

En `src/lib/query-client.ts` (`createQueryClient`):

- `staleTime` de 30 s: evita pedir dos veces lo que el loader o el preload acaban de traer.
- `refetchOnWindowFocus` activado: al volver a la pestaña se refresca, y una sesión cerrada desde fuera se nota.
- `retry` solo para `503` y fallos de red, como mucho 2 veces (`shouldRetry(failureCount, error)`, exportada y con tests). Por defecto TanStack Query reintenta 3 veces cualquier error, también un `404`. Se puede cambiar con la opción `retry` de `createQueryClient`: los tests pasan `false` para ver un error al momento.
- Mutaciones sin reintento.

## Consultas secundarias

Lo que no es el dato principal de la ruta (opciones de un combobox, búsquedas dentro de un diálogo) usa `useQuery` con `placeholderData: keepPreviousData`: la lista no parpadea mientras llega la siguiente búsqueda.

## Mutaciones

Un hook por operación en `queries.ts` (`useCreateBook`, `useReturnLoan`…). En `onSuccess`, `return Promise.all([...invalidateQueries])`: la mutación sigue «pendiente» hasta tener los datos nuevos, así el botón no se libera antes de que cambie la pantalla.

```ts
export function useCreateLoan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookId, body }: { bookId: string; body: CreateLoanRequest }) =>
      api.loans.create(bookId, body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: loanQueries.all }),
        queryClient.invalidateQueries({ queryKey: bookQueries.all }),
      ]),
  });
}
```

**Invalidar por recurso, sin actualizaciones optimistas:** cada mutación invalida su recurso y los que muestran sus datos. Con los datos de una casa, pedir algo de más no se nota, y nunca queda una pantalla desfasada por olvidar una clave.

| Mutación de…                                       | Invalida                                                                                |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| libros                                             | `books` y `readings` (las lecturas muestran el título; borrar un libro borra las suyas) |
| autores, géneros, sagas (crear, renombrar, borrar) | su recurso y `books` (el listado muestra sus nombres)                                   |
| préstamos                                          | `loans` y `books` (estado «prestado»)                                                   |
| lecturas                                           | `readings`                                                                              |
| usuarios                                           | `users`, `readings` (nombres) y `session` (el admin editándose a sí mismo)              |
| mi cuenta (nombre)                                 | `session`, `readings` y `users` (el listado del admin muestra su nombre)                |

Si una pantalla nueva muestra datos de otro recurso, añádelo a esta tabla.

**Borrar lo que se está viendo** (p. ej. el libro desde su ficha): navegar fuera primero, luego `removeQueries` del detalle e invalidar la lista. Si no, la ficha se volvería a pedir y daría `404`.

## Errores: una sola vía

- El api-client lanza `ApiError` (`statusCode`, `message`). Un fallo de red llega como el `TypeError` de `fetch` y se trata como un `503`.
- **`src/lib/errors.ts`:** `isApiError(error, status?)` y `errorMessage(error)`, que da:
  - `400`, `404`, `409`: el `message` de la API (pensado para personas).
  - `403`: «No tienes permiso para esto».
  - `503` y fallos de red: «Jarvis no responde, prueba en un momento».
  - `500` y lo demás: «Algo ha fallado».

| Código        | Consulta                                   | Mutación                                                                                     |
| ------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `401`         | al login                                   | al login                                                                                     |
| `400` / `409` | —                                          | desde un formulario: en el formulario; desde un botón o confirmación: aviso con el `message` |
| `403`         | `errorComponent`                           | aviso                                                                                        |
| `404`         | `notFound()` en el loader                  | aviso con el `message`                                                                       |
| `500`         | `errorComponent`                           | aviso                                                                                        |
| `503` / red   | reintenta 2 veces y luego `errorComponent` | aviso                                                                                        |

**Dónde se hace:** `createQueryClient({ onUnauthorized, retry? })` pone `onError` en `QueryCache` y `MutationCache`:

- **`401`** → llama a `onUnauthorized`. Es `redirectToLogin(router)` de `router.tsx` (la usan `main.tsx` y `renderRoute()` de los tests, así el test prueba el mismo código que la app): `queryClient.clear()` y `router.navigate` a `/login?redirect=…` (la ruta actual), salvo si la ruta actual ya es `/login` (`router.state.location.pathname`), que no hace nada: con la sesión caducada, al volver a la pestaña se refrescan a la vez todas las consultas activas y cada `401` la llama; sin esa comprobación habría varios `clear()` y `navigate` seguidos y el `redirect` podría quedar anidado (`/login?redirect=/login?redirect=…`). Excepción: `meta: { handles401: true }`, donde el `401` significa otra cosa:
  - **La mutación de login:** credenciales malas. Siempre. El formulario pinta un mensaje fijo de la web («Email o contraseña incorrectos»), no el `message` de la API.
  - **`sessionQuery`:** solo mientras aún no tiene datos (`query.state.data === undefined`), es decir, en la primera carga, cuyo `401` resuelve el `beforeLoad` (ver `rutas.md`). Un `401` al refrescar una sesión ya cargada (p. ej. al volver a la pestaña) va al login como cualquier otro: `useSuspenseQuery` no lanza el error si ya hay datos, y sin esto una pantalla cuya única consulta es la sesión (`/gestion/cuenta`) no notaría que la sesión se cerró.
  ```ts
  onError: (error, query) => {
    if (!isApiError(error, 401)) return;
    if (query.meta?.handles401 && query.state.data === undefined) return;
    onUnauthorized();
  },
  ```
- **Mutaciones, cualquier otro error** → `toast.error(errorMessage(error))`, salvo con `meta: { handlesErrors: true }` (los formularios, ver `formularios.md`). P. ej., si falla el logout (`503`, red), aviso y te quedas (ver `rutas.md`).
- **Consultas, otros errores:** no hay aviso; llegan al `errorComponent` (o al `notFound()`) de la ruta.
- El `meta` se tipa una vez con el `Register` de TanStack Query (en `lib/query-client.ts`):
  ```ts
  declare module '@tanstack/react-query' {
    interface Register {
      queryMeta: { handles401?: boolean };
      mutationMeta: { handles401?: boolean; handlesErrors?: boolean };
    }
  }
  ```

**`errorComponent` compartido** (`src/components/route-error.tsx`, `defaultErrorComponent` del router): muestra `errorMessage(error)` y un botón «reintentar» que resetea la consulta fallida (`useQueryErrorResetBoundary`) y hace `router.invalidate()`.
