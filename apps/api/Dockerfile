# syntax=docker/dockerfile:1
#
# Build từ THƯ MỤC GỐC của monorepo (không phải từ apps/api):
#   docker build -f apps/api/Dockerfile -t petshop-api .

ARG NODE_VERSION=22
ARG PNPM_VERSION=12.21.0

# ---------- base: Node + pnpm ----------
FROM node:${NODE_VERSION}-slim AS base
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo

# ---------- build: cài đủ thư viện và biên dịch TypeScript ----------
FROM base AS build
# Copy file khai báo trước để tận dụng cache khi code đổi mà thư viện không đổi
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
RUN pnpm install --frozen-lockfile --filter api...

COPY apps/api ./apps/api
RUN pnpm --filter api build

# ---------- prod-deps: chỉ thư viện cần khi chạy (không có devDependencies) ----------
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
RUN pnpm install --prod --frozen-lockfile --filter api...

# ---------- runtime: image cuối, nhỏ gọn ----------
FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /repo

COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=node:node /repo/apps/api/dist ./apps/api/dist
COPY --from=build --chown=node:node /repo/apps/api/package.json ./apps/api/package.json

# Chạy bằng user thường, không dùng root
USER node
EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]