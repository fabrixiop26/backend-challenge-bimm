FROM node:24-alpine AS base

# Corepack is built into Node, cleaner than npm i -g pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# ---------------------------------------------------
# Stage 1: Build dependencies & production modules
# ---------------------------------------------------
FROM base AS dependencies

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches

# Install all dependencies (dev + prod)
RUN pnpm install --frozen-lockfile

# ---------------------------------------------------
# Stage 2: Build the app
# ---------------------------------------------------
FROM base AS build

WORKDIR /app
COPY . .
COPY --from=dependencies /app/node_modules ./node_modules

RUN pnpm build

FROM base AS prod-dependencies

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches

# Install strictly production dependencies cleanly from lockfile
RUN pnpm install --frozen-lockfile --prod
FROM base AS deploy

WORKDIR /app

# Copy production node_modules from the clean prod-dependencies stage
COPY --from=prod-dependencies /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/dist/ ./dist/

EXPOSE 3000

CMD ["sh", "-c", "npm run migrations:run && npm run start:prod"]
