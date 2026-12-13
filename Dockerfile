# Imagen de producción de Refuerza: un solo contenedor con la API y el frontend construido.
# Ningún secreto entra en la imagen: JWT_SECRET y SEED_* se pasan como variables del proveedor.
# AGENTS.md: Node 22.22.2+ o 24.15+.
ARG NODE_IMAGE=node:24.15-bookworm-slim

# 1) Build del frontend (Vite) → /build/frontend/dist
FROM ${NODE_IMAGE} AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Dependencias de producción del backend. Herramientas de compilación por si better-sqlite3
#    no encuentra binario precompilado; se quedan en esta etapa y no llegan a la imagen final.
FROM ${NODE_IMAGE} AS backend-deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /build/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

# 3) Imagen final: solo node_modules de producción, código del backend y el build del frontend.
FROM ${NODE_IMAGE}
ENV NODE_ENV=production \
    PORT=3001 \
    DB_FILE=./data/refuerza.db \
    FRONTEND_DIST=../frontend-dist
WORKDIR /app/backend
COPY --from=backend-deps --chown=node:node /build/backend/node_modules ./node_modules
COPY --chown=node:node backend/package.json ./
COPY --chown=node:node backend/src ./src
COPY --from=frontend --chown=node:node /build/frontend/dist /app/frontend-dist
# Carpeta de SQLite escribible por el usuario sin privilegios (disco efímero en el plan gratis).
RUN mkdir -p data && chown node:node data
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3001)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/app.js"]
