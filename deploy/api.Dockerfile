FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@10.30.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY scripts/pnpm-only.mjs scripts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
FROM deps AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm generate && node scripts/build-api.mjs
FROM deps AS production
RUN pnpm --filter @dailyhub/api... install --prod --frozen-lockfile --ignore-scripts
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production /app/ ./
COPY --from=build /app/apps/api/dist ./apps/api/dist
USER node
EXPOSE 3100
CMD ["sh","-ec","node apps/api/dist/db/migrate.js && exec node apps/api/dist/main.js"]
