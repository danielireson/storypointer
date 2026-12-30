FROM node:26.15.1-bookworm-slim AS base
WORKDIR /app
RUN npm install --global pnpm@12.30.1
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.json ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/game/package.json packages/game/
COPY packages/contracts/package.json packages/contracts/

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY apps apps
COPY packages packages
RUN pnpm build

FROM base AS deps
RUN pnpm --filter @storypointer/server... install --prod --frozen-lockfile

FROM node:26.15.1-bookworm-slim
WORKDIR /app
COPY --from=deps /app/ ./
COPY --from=build /app/packages/contracts/dist packages/contracts/dist/
COPY --from=build /app/packages/game/dist packages/game/dist/
COPY --from=build /app/apps/server/dist apps/server/dist/
COPY --from=build /app/apps/web/dist apps/web/dist/
ARG GIT_REVISION=local
ENV NODE_ENV=production PORT=3000 GIT_REVISION=$GIT_REVISION
USER node
EXPOSE 3000
CMD ["node","apps/server/dist/index.js"]
