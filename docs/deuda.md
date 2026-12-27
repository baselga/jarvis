# Deuda técnica y mejoras

Lo que se deja para más adelante a sabiendas. Cada entrada: qué pasa, por qué importa y de dónde sale. Cuando se resuelva, se borra (queda en git). `/jarvis-phase` la revisa al empezar una fase para decidir qué entra.

## Deuda

- **La imagen `prod` no aplica migraciones ni ejecuta el seed.** Hoy solo lo hace `dev` al arrancar. Resolver al desplegar, en la fase 4. _(tareas 1 y 4)_
- **Arranque sin BD:** si Postgres no está listo cuando arranca la API (`server.ts`, migraciones), no se reintenta. Hay que verlo al desplegar, en la fase 4, junto con la entrada de la imagen `prod`. _(tarea 16)_
- **Sin límite de intentos de login.** Fuerza bruta posible contra `/auth/login`; `@fastify/rate-limit`. Fase 4, al exponer la API fuera de casa. _(tarea 5)_
- **Sin build de producción de la web:** solo existe el destino `dev`. En la fase 4 hacen falta la imagen con estáticos servidos por Caddy y decidir cómo resuelve el build `@jarvis/*`, porque hoy Vite usa la condición `development` y carga desde `src/`. _(tarea 4 de la fase 2)_
- **CRUD repetido en `authors`, `genres` y `sagas`** (~250 líneas casi iguales). Extraer uno genérico cuando llegue una cuarta entidad «solo nombre». _(tarea 10)_

## Mejoras posibles

- **Búsqueda sin índice:** `unaccent(col) ILIKE …` recorre la tabla entera, porque `unaccent` no es `IMMUTABLE` y no se puede indexar. Con unos cientos de libros no se nota. Si la biblioteca crece mucho: un wrapper `IMMUTABLE` de `unaccent` + índice `pg_trgm` sobre él. _(tarea 18)_
- **Lista «por leer»:** el diseño de la web la tenía («pendiente»), pero no existe en el modelo. Sería una entidad nueva en la API (libro + miembro + fecha). _(entrevista de la fase 2)_
- **Estado de lectura en el listado de libros:** `GET /books` no trae lecturas, así que la web solo muestra «leyendo/leído» en la ficha y en «mis lecturas». Si se quiere en la tabla: un campo `myReading` en el listado o un filtro `readingStatus`. _(entrevista de la fase 2)_
- **Recuento de libros por autor, género o saga:** la API no lo da, así que la confirmación de borrar del catálogo no puede decir cuántos libros tiene, y el `409` solo llega después de confirmar. Si se quiere: un `bookCount` en los listados del catálogo. _(tarea 8 de la fase 2)_
- **Tests e2e de la web:** uno con Playwright contra el Docker real («login → crear libro → prestarlo»). Da mucha confianza, pero añade navegadores en Docker y datos de prueba. _(entrevista de la fase 2)_
- **OpenAPI con cuerpo opcional marcado como obligatorio:** en `POST /loans/{id}/return` y `POST /books/{id}/readings` el cuerpo es opcional (`.nullish()`), pero `/docs/json` dice `requestBody.required: true` (`@fastify/swagger` lo fija siempre que hay `schema.body`). Solo es documentación: el cliente tipado usa `@jarvis/schemas`. Si algún cliente se genera desde el OpenAPI, un `transformObject` en `registerOpenApi` que ponga `required: false` cuando el esquema es `nullable`. _(tarea 21)_
- **Contraste de los bordes de los campos:** `border` sobre `background` da 1.6:1, por debajo del 3:1 que pide WCAG para los bordes de los controles. Se acepta como en el canvas (etiqueta visible y foco en `primary`); si molesta en el uso real, un tono de `input` más claro solo para los campos. _(tarea 2 de la fase 2)_
- **Cancelación en `api-client`:** `request` no acepta `AbortSignal`, así que una consulta que TanStack Query descarta (cambio de filtro, desmontaje) sigue hasta el final. Con datos de casa no se nota; si hace falta, se añade `signal` como opción de `request` y se pasa desde las `queryFn`. _(tarea 3 de la fase 2)_
- **Parpadeo al borrar la última fila de una página del catálogo:** si es la única de una página > 1, durante un instante se ve «Esta página está vacía.» antes de pasar a la anterior. `mutateAsync` espera a la invalidación (que recarga la página ya vacía) y solo después se navega. Arreglarlo obliga a separar en el hook el borrado de la invalidación, y dura lo que tarda la recarga. _(tarea 8 de la fase 2)_
- **Filtros de libros con más de 200 autores, géneros o sagas:** los desplegables del listado piden la página más grande de la API (`limit: 200`). Más allá, un autor no sale en el desplegable y, si llega por la URL, su chip dice «autor: desconocido» (la tabla sí filtra bien). Con una biblioteca de casa no se llega; si pasa, cambiar el `<select>` por la `Combobox` con búsqueda en el servidor (tarea 11). _(tarea 9 de la fase 2)_
- **Prettier no comprueba los Markdown:** `.prettierignore` excluye `*.md`, así que las tablas de las guías se desalinean sin avisar y el `CLAUDE.md` raíz ya no pasaría Prettier. Quitar la exclusión y formatear todos los `.md` de una vez. _(tarea 1 de la fase 2)_
