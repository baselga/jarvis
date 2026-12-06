# @jarvis/web

Web de gestión de la casa: React + Vite + TanStack Router y Query + Tailwind v4. Habla con la API a través del proxy de Vite (`/api/*`), con `@jarvis/api-client`.

Cómo está hecha y por qué: [`docs/web.md`](../../docs/web.md). Convenciones para programar: [`CLAUDE.md`](CLAUDE.md) y las guías de [`docs/`](docs/).

## Arrancar

### En Docker (lo normal)

Desde la raíz del monorepo:

```sh
docker compose up -d      # Postgres + API + web
```

La web queda en <http://localhost:5173>. El código del host está montado en el contenedor: al guardar, Vite recarga la página.

### En el host

Con la API levantada (en Docker o en el host) y el servicio `web` parado (`docker compose stop web`), porque los dos usan el puerto 5173:

```sh
pnpm --filter @jarvis/web dev
```

### El proxy y `API_PROXY_TARGET`

El navegador pide todo a Vite, que reenvía `/api/*` a la API quitando el prefijo (`/api/health` → `/health`). Así solo hay un origen: sin CORS y con la cookie de sesión como en producción (allí lo hará Caddy).

`API_PROXY_TARGET` dice adónde reenviar: `http://api:3000` en Docker (lo pone `docker-compose.yml`) y, si no está, `http://localhost:3000` (la API publicada en el host).

## Iniciar sesión

`/` lleva a `/gestion/libros`, que exige sesión: sin ella, `/login` (y tras entrar, vuelta a donde ibas). Usuarios de desarrollo:

- El admin que crea `db:seed` con `ADMIN_*` del `.env`.
- `adulto@jarvis.local` e `invitado@jarvis.local` (contraseña `jarvis-dev`), que crea `db:sample`.

Ambos comandos, en «Comandos» del `CLAUDE.md` raíz.

## `/estado`

Página de diagnóstico, sin sesión: pide `/health` a la API por el proxy y muestra si responden la API y la base de datos.

| Muestra              | Significa                                                               |
| -------------------- | ----------------------------------------------------------------------- |
| `api: ok · db: up`   | Todo bien.                                                              |
| `api: ok · db: down` | La API responde, pero no llega a Postgres (`503`).                      |
| `api: no responde`   | El proxy no llega a la API (`502`, red…); entre paréntesis, el detalle. |

## `/muestrario`

Solo en desarrollo (en producción da 404): <http://localhost:5173/muestrario> enseña cada componente de la interfaz con sus variantes, los colores del tema y la tipografía. Sirve para revisarlos a ojo contra [`docs/diseno.md`](docs/diseno.md); cada componente nuevo añade aquí su sección. Los ejemplos no hacen peticiones.

## Comandos

Desde la raíz, con `--filter @jarvis/web`, o dentro de `apps/web`:

| Comando     | Qué hace                                         |
| ----------- | ------------------------------------------------ |
| `dev`       | Servidor de desarrollo de Vite en el puerto 5173 |
| `typecheck` | Tipos de `src/` y de `vite.config.ts` (`tsc -b`) |
| `lint`      | ESLint                                           |
| `test`      | Vitest + Testing Library + MSW                   |

## Devtools

Solo en desarrollo, como botones flotantes: abajo a la izquierda los de TanStack Query (la caché: claves, estado y datos de cada consulta) y abajo a la derecha los del router (la ruta activa, sus params y loaders). En producción no se cargan.
