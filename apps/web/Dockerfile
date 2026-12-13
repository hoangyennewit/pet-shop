# syntax=docker/dockerfile:1
#
# Build từ THƯ MỤC GỐC của monorepo (không phải từ apps/web):
#   docker build -f apps/web/Dockerfile -t petshop-web \
#     --build-arg NEXT_PUBLIC_API_URL=http://localhost:3001/v1 .
#
# Yêu cầu trong apps/web/next.config.ts:
#   output: "standalone"
#   outputFileTracingRoot: path.join(process.cwd(), "../../")

ARG NODE_VERSION=22
ARG PNPM_VERSION=12.21.0

# ---------- base: Node + pnpm ----------
FROM node:${NODE_VERSION}-slim AS base
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo

# ---------- build ----------
FROM base AS build
# NEXT_PUBLIC_* được nhúng vào bundle lúc build, nên phải truyền ở đây
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages ./packages
RUN pnpm install --frozen-lockfile --filter web...

COPY apps/web ./apps/web
RUN pnpm --filter web build

# ---------- runtime: chỉ chứa bản standalone của Next.js ----------
FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /repo

COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public

USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]