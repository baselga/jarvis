# Se construye desde la raíz del monorepo (contexto "."), porque la web
# necesita el lockfile y los paquetes de `packages/`.

# ---------- base: Node + pnpm ----------
FROM node:24-alpine AS base
# Corepack instala la versión exacta de pnpm del campo `packageManager`.
RUN corepack enable
WORKDIR /app

# ---------- deps: dependencias de todo el workspace ----------
FROM base AS deps
# Primero solo los manifiestos: mientras no cambien, Docker reutiliza la capa
# del `pnpm install` aunque cambie el código.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/schemas/package.json packages/schemas/
COPY packages/api-client/package.json packages/api-client/
RUN pnpm install --frozen-lockfile

# ---------- dev: el código llega montado como volumen ----------
FROM deps AS dev
ENV NODE_ENV=development
EXPOSE 5173
CMD ["pnpm", "--filter", "@jarvis/web", "dev"]

# El build de producción (estáticos servidos por Caddy) llega en la fase 4.
