# Jarvis

Asistente doméstico con IA que conoce los datos de casa (libros, compra, tareas, recetas) y se aloja en un servidor propio. Objetivos y fases: [`docs/PLAN.md`](docs/PLAN.md). Estado: [`docs/fases/`](docs/fases/).

## Requisitos

- Docker con Docker Compose.
- Node 24 (`.nvmrc`) y pnpm (`corepack enable`) en el host, para el editor, tipos y tests.

## Arrancar

```sh
cp .env.example .env        # y cambia POSTGRES_PASSWORD
pnpm install                # dependencias en el host (editor, typecheck, tests)
docker compose up -d        # Postgres + API + web
curl localhost:3000/health  # → {"status":"ok","db":"up"}
```

La web queda en <http://localhost:5173>; <http://localhost:5173/estado> muestra si responden la API y la base de datos. Más en [`apps/web/README.md`](apps/web/README.md).

Tras cambiar dependencias: `docker compose up -d --build -V`.

Para entrar hace falta un usuario: `db:seed` crea el primer admin (con `ADMIN_*` del `.env`) y `db:sample` carga datos de ejemplo. Cómo, y cómo probar la API desde Swagger UI (`localhost:3000/docs`): [`apps/api/README.md`](apps/api/README.md).

## Comandos

| Comando               | Qué hace          |
| --------------------- | ----------------- |
| `pnpm -r typecheck`   | Comprueba tipos   |
| `pnpm -r test`        | Tests (Vitest)    |
| `pnpm -r lint`        | ESLint            |
| `pnpm format`         | Prettier          |
| `docker compose logs -f api` | Logs de la API |
| `docker compose logs -f web` | Logs de la web |

## Estructura

```
apps/api/            API REST del hogar (Fastify + Drizzle + PostgreSQL) — ver su README
apps/web/            Web de gestión (React + Vite + TanStack Router y Query) — ver su README
packages/schemas/    Esquemas Zod compartidos (fuente de verdad de los tipos)
packages/api-client/ Cliente tipado de la API (lo usan la web y, más adelante, el asistente)
docs/                Plan del proyecto, resumen de cada fase, dominio del hogar y documentación del backend y de la web
```

Para entender el backend: [`docs/backend.md`](docs/backend.md) (cómo está hecho y por qué) y [`docs/api-contrato.md`](docs/api-contrato.md) (lo que necesita quien la consume).

La app `assistant` y el satélite de voz (`voice/`) se crean en su fase.
