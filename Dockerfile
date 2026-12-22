# Một image cho cả API và web (chạy demo/nội bộ). Build từ thư mục gốc repo.
FROM node:24-slim
RUN npm install -g pnpm@12.21.0
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

COPY . .
# NEXT_PUBLIC_* được nhúng vào bundle lúc build.
ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
RUN pnpm --filter @pet-shop/shared build && pnpm --filter api build \
  && NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID pnpm --filter web build
USER node
