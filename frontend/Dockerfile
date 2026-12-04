# TechSwap – Frontend (React + Vite) servido por Nginx

# ---------- Etapa 1: build ----------
FROM node:22-alpine AS build

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Vacías = rutas relativas (/api, /api/v1, /media). El código usa `??`, así que
# una cadena vacía evita el fallback a http://localhost:8000 / :3001.
ARG VITE_DJANGO_URL=""
ARG VITE_RAILS_URL=""
ENV VITE_DJANGO_URL=${VITE_DJANGO_URL} \
    VITE_RAILS_URL=${VITE_RAILS_URL}

RUN pnpm build

# ---------- Etapa 2: servir estáticos ----------
FROM nginx:1.28-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
