# syntax=docker/dockerfile:1
# Multi-stage build: deps → compile → minimal runtime (NestJS backend2)

# -----------------------------------------------------------------------------
# Stage 1 — install all dependencies (incl. devDependencies for nest build)
# -----------------------------------------------------------------------------
FROM node:22.12-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat python3 make g++
COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Stage 2 — compile TypeScript to dist/
# -----------------------------------------------------------------------------
FROM node:22.12-alpine AS build
WORKDIR /app
RUN apk add --no-cache libc6-compat python3 make g++
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
RUN npm prune --omit=dev

# -----------------------------------------------------------------------------
# Stage 3 — production image (non-root, no source, only dist + prod node_modules)
# -----------------------------------------------------------------------------
FROM node:22.12-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV WEBSITE_PLATFORM_ROOT=/platform

RUN addgroup -g 1001 -S app && adduser -S app -u 1001 -G app

COPY package.json package-lock.json ./
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/dist ./dist

USER app
EXPOSE 5002

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:5002/api-docs',(r)=>process.exit(r.statusCode>=200&&r.statusCode<400?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "dist/main.js"]
