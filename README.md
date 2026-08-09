# BIMM Backend Challenge

Backend service for the BIMM FullStack Developer Challenge. Pulls vehicle data from the [NHTSA](https://vpic.nhtsa.dot.gov/api/) public API as XML, transforms it into JSON, persists it to SQLite, and exposes it through a single GraphQL endpoint.

## Table of Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Install dependencies](#1-install-dependencies)
  - [2. Configure environment](#2-configure-environment)
  - [3. Run Redis](#3-run-redis)
  - [4. Run migrations](#4-run-migrations)
  - [5. Start the app](#5-start-the-app)
- [Environment Variables](#environment-variables)
- [Running with Docker](#running-with-docker)
- [Optional: Nix / devenv](#optional-nix--devenv)
- [Data Model](#data-model)
- [GraphQL API](#graphql-api)
  - [Schema](#schema)
  - [Playground](#playground)
  - [Example Queries](#example-queries)
  - [Dataloader & N+1 Problem](#dataloader--n1-problem)
- [HTTP API](#http-api)
- [Ingestion Pipeline](#ingestion-pipeline)
- [Error Handling](#error-handling)
- [Logging](#logging)
- [Configuration](#configuration)
- [Testing](#testing)
- [Project Structure](#project-structure)

---

## Architecture

```mermaid
flowchart LR
  REST[POST /internal/vehicles/ingestion\n?limit=N] --> SERVICE[IngestVehicleDataService\nstart]
  NHTSA[NHTSA vPIC XML API] -->|getAllMakes| FETCH[VehicleDataSource\nfetchAllMakes]
  FETCH -->|XML| XML2JSON[XML -> JSON transform\nclass-transformer + shuffle]
  XML2JSON --> DB[(SQLite\nTypeORM)]
  SERVICE --> ENQ1[enqueue 1 ingestion job]
  ENQ1 --> Q1[(BullMQ queue\ningestion)]
  Q1 --> PROD[IngestVehicleJobProducer\nchunks makes × 100]
  PROD --> ENQ2[enqueue per-make jobs]
  ENQ2 --> Q2[(BullMQ queue\nvehicles_queue)]
  DB --> PROD
  Q2 --> WORKER[Worker: fetch vehicle types\nrate-limited, retries + backoff]
  WORKER --> XML2JSON2[XML -> JSON transform]
  XML2JSON2 --> DB
  DB --> GQL[GraphQL endpoint\n/graphql]
  GQL --> CLIENT[Client / Playground]
```

The service is split into **domain** (ports, entities, errors), **application** (services, job producers/processors), and **infrastructure** (HTTP, persistence, GraphQL, transform) layers.

## Tech Stack

| Layer            | Choice                                      |
| ---------------- | ------------------------------------------- |
| Framework        | NestJS 11                                   |
| Language         | TypeScript                                  |
| Package manager  | pnpm                                        |
| GraphQL          | Apollo Server + @nestjs/graphql             |
| ORM / datastore  | TypeORM + SQLite                            |
| Queue            | BullMQ (Redis)                              |
| HTTP             | Axios (@nestjs/axios)                       |
| Logging          | Winston (nest-winston), JSON structured     |
| Validation       | class-validator / class-transformer         |
| Tests            | Jest + supertest                            |

## Prerequisites

- **Node.js ≥ 24**
- **pnpm ≥ 9**
- **Redis** running locally (defaults to `localhost:6379`)

Alternatively, skip manual setup and use the [Nix / devenv](#optional-nix--devenv) or [Docker](#running-with-docker) paths.

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

> The repo uses a `pnpm-workspace.yaml` with `allowBuilds` entries so native deps (`sqlite3`, etc.) build correctly on install.

### 2. Configure environment

The app loads `.env.${NODE_ENV}` at startup. Start from the example:

```bash
cp .env.example .env.development
cp .env.example .env.production
```

Fill in the values (see the [Environment Variables](#environment-variables) table). A minimal development file:

```bash
# .env.development
APP_PORT=3000
DATABASE_PATH="db/app.sqlite"
LOG_LEVEL="debug"
APP_NAME="api"
INGESTION_API_URL="https://vpic.nhtsa.dot.gov/api"
REDIS_HOST="localhost"
REDIS_PORT=6379
```

`NODE_ENV` selects the file, e.g. `pnpm start:dev` uses `.env.development`.

### 3. Run Redis

BullMQ needs Redis. Start it any way you like:

```bash
# Docker
docker run --rm -p 6379:6379 redis:7-alpine

# or via docker compose (see below)
docker compose up redis

# or with devenv (see the devenv section)
```

### 4. Run migrations

The datastore uses explicit migrations (`synchronize: false`):

```bash
pnpm build:migrations
pnpm migrations:run
```

_Note_: We need to build a small subset of the app first to run migrations against the compiled code. That's what `build:migrations` does

> Uses `db/datasource.ts` and the `DATABASE_PATH` env var. Creates `makes`, `vehicle_types`, and the `migrations_history` table.

### 5. Start the app

```bash
# development (watch mode, GraphQL playground enabled)
pnpm start:dev

# build + production
pnpm build
pnpm start:prod
```

Then:

- GraphQL playground -> <http://localhost:3000/graphql>
- Health check -> <http://localhost:3000/>
- Trigger ingestion -> `POST /internal/vehicles/ingestion`

### Build

```bash
pnpm build        # compiles to dist/src/main.js
pnpm start:prod   # node dist/src/main
```

## Environment Variables

| Variable             | Required | Default        | Description                                          |
| -------------------- | -------- | -------------- | ---------------------------------------------------- |
| `APP_NAME`           | no       | -              | Name of the app (used in logs)                       |
| `APP_PORT`           | yes      | -              | Port the HTTP server listens on                      |
| `DATABASE_PATH`      | yes      | `./db/app.sqlite` | Path to the SQLite file                          |
| `LOG_LEVEL`          | yes      | -              | `error` \| `warn` \| `info` \| `debug` \| `verbose`  |
| `INGESTION_API_URL`  | yes      | -              | Base URL of the NHTSA vPIC API                       |
| `REDIS_HOST`         | yes      | `localhost`    | Redis host for the BullMQ queue                      |
| `REDIS_PORT`         | yes       | `6379`         | Redis port                                           |
| `NODE_ENV`           | no       | `development`  | Selects `.env.${NODE_ENV}`; enables playground/debug in development |

> Configuration is validated at startup via `src/config/env.validation.ts`. A missing/invalid required variable aborts the process with a descriptive error.

## Running with Docker

A multi-stage `Dockerfile` and a `docker-compose.yml` are included. Compose runs Redis + the app together with minimal setup:

```bash
docker compose up --build
```

The app will be available at <http://localhost:3000>. To trigger data ingestion once it is up:

```bash
curl -X POST http://localhost:3000/internal/vehicles/ingestion
```

Build the image manually:

```bash
docker build -t bimm-backend .
docker run --rm -p 3000:3000 \
  -e APP_PORT=3000 \
  -e DATABASE_PATH=/data/app.sqlite \
  -e LOG_LEVEL=info \
  -e INGESTION_API_URL=https://vpic.nhtsa.dot.gov/api \
  -e REDIS_HOST=host.docker.internal \
  -e REDIS_PORT=6379 \
  bimm-backend
```

The image runs migrations on startup before launching the server.

## Optional: Nix / devenv

The repo ships a [devenv](https://devenv.sh) setup that provisions **Node 24**, **pnpm**, and a managed **Redis** service - no manual installs required.

To start the Redis service run this in a terminal at the root of the app (it might take a while to install everything needed)
```bash
devenv up
```

Then you enter in the devenv shell, run
```bash
devenv shell
```

It might take a while for everything to be ready but once inside the devenv shell, follow the standard flow:

```bash
pnpm install
cp .env.example .env.development   # and fill values
pnpm build:migrations
pnpm migrations:run
pnpm start:dev
```

## Data Model

Three tables, a many-to-many relationship between makes and vehicle types (a vehicle type can be reused across makes):

### `makes`

| Column       | Type      | Constraints        | Notes                             |
| ------------ | --------- | ------------------ | --------------------------------- |
| `id`         | INTEGER   | PRIMARY KEY        | NHTSA `Make_ID`                   |
| `name`       | VARCHAR   | NOT NULL           | NHTSA `Make_Name`                 |

### `vehicle_types`

| Column    | Type      | Constraints   | Notes                 |
| --------- | --------- | ------------- | --------------------- |
| `id`      | INTEGER   | PRIMARY KEY   | NHTSA `VehicleTypeId` |
| `name`    | VARCHAR   | NOT NULL      | NHTSA `VehicleTypeName` |

Vehicle types are stored once (deduplicated by NHTSA `VehicleTypeId`) and shared across makes.

### `make_vehicle_types`

| Column           | Type    | Constraints                                           | Notes            |
| ---------------- | ------- | ----------------------------------------------------- | ---------------- |
| `make_id`        | INTEGER | PK part, FK -> `makes(id)` ON DELETE CASCADE           | Parent make      |
| `vehicle_type_id`| INTEGER | PK part, FK -> `vehicle_types(id)` ON DELETE CASCADE   | Shared type      |

Composite primary key `(make_id, vehicle_type_id)` prevents duplicate links.

Deletion semantics:
- Deleting a `vehicle_types` row cascades through the join table, removing the type from every make that linked to it.
- Deleting a `makes` row cascades through the join table only - the shared `vehicle_types` rows are **not** deleted.

Entities live in `src/vehicules/infrastructure/persistence/typeorm/`.

## GraphQL API

Single endpoint: **`/graphql`** (Apollo). The schema is auto-generated (`src/schema.gql`) by `@nestjs/graphql` from the resolvers and object types. Types, fields, queries, and pagination args carry `description`s in the decorators, so the schema and GraphiQL's docs panel are self-documenting.

### Schema (Last revision)

```graphql
type VehicleType {
  typeId: Int!
  typeName: String!
}

type Make {
  makeId: Int!
  makeName: String!
  vehicleTypes: [VehicleType!]!
}

type Query {
  makes(limit: Int = 25, offset: Int = 0): [Make!]!
  make(id: Int!): Make
}
```

Pagination arguments are clamped to `1 ≤ limit ≤ 100`, `offset ≥ 0`.

### Playground

The interactive **GraphQL Playground (GraphiQL)** is enabled at:

```
http://localhost:3000/graphql
```

Open it in your browser, paste any example below, and hit the play button. Introspection is enabled as well

_Note_: Playground and instrospection are enabled ONLY to make testing this application easier, they must not be enabled freely in production unless there is a safety mechanism in place to restrict access

![GraphQL Playground](assets/gql-playground.png)

### Example Queries

**1. List makes (paginated):**

```graphql
query ListMakes {
  makes(limit: 10, offset: 0) {
    makeId
    makeName
  }
}
```

**2. Single make by id:**

```graphql
query GetMake {
  make(id: 440) {
    makeId
    makeName
  }
}
```

**3. Make with its vehicle types (dataloader-batched):**

```graphql
query MakeWithTypes {
  make(id: 440) {
    makeId
    makeName
    vehicleTypes {
      typeId
      typeName
    }
  }
}
```

**4. List makes + nested vehicle types (the N+1 case - handled by the dataloader):**

```graphql
query MakesWithTypes {
  makes(limit: 25) {
    makeId
    makeName
    vehicleTypes {
      typeId
      typeName
    }
  }
}
```
### Dataloader & N+1 Problem

GraphQL resolvers can easily cause an **N+1 query problem**. With a naive resolver, fetching `makes` then resolving `vehicleTypes` for each one triggers one DB query per make - if the list returns 25 makes, that's **1 + 25** queries.

Example of the naive anti-pattern:

```
makes (1 query) -> for each make: vehicleTypes (N queries) = N + 1 total
```

This repo avoids it with a **DataLoader** (`@strv/nestjs-dataloader`): `src/vehicules/infrastructure/gql/make-vehicle-type.loader.ts`.

How it works:

1. The `vehicleTypes` field resolver in `MakeResolver` does **not** query the DB directly. It calls `loader.load(make.makeId)` and returns the deferred result.
2. The DataLoader **batches** all `load()` calls made in the same tick of the request, collects the requested `makeId`s, and executes a **single** query: `vehicle_types INNER JOIN make_vehicle_types WHERE make_id IN (...)` (via `findForMake`).
3. Results are grouped by parent via `aggregateBy((v) => v.makeId)` and returned to each resolver.
4. The loader is **per-request** (created fresh for each GraphQL request), so it also acts as an in-memory cache for duplicated keys within that request - batching *and* deduplication.

Result: the example query above becomes **2 queries total** (1 for makes, 1 for all vehicle types) regardless of how many makes are in the list.

## HTTP API

### Health check

```
GET /
```

Returns a simple `Hello World!` probe (useful for liveness).

### Trigger ingestion

```
POST /internal/vehicles/ingestion?limit=10
```

Starts the ingestion pipeline (see below) and returns `202 Accepted`:

```json
{ "jobId": 42, "status": "queued" }
```

Query params:

| Param   | Default | Description                                                        |
| ------- | ------- | ------------------------------------------------------------------ |
| `limit` | `10`    | Max makes to ingest in this run. `0` = all.  |

The actual per-make work happens asynchronously on the BullMQ queues. `jobId` is the id of the single "ingestion" trigger job.

## Ingestion Pipeline

1. `POST /internal/vehicles/ingestion?limit=N` calls `IngestVehicleDataService.start(N)`.
2. `VehicleDataSource` fetches all makes from `INGESTION_API_URL/vehicles/getallmakes?format=XML` and parses the XML response.

   > **In-memory note:** TypeORM's `.stream()` is not supported by the sqlite3 driver, so the full make list (and later the producer's `findAll`) is loaded in memory rather than streamed.

3. The makes are sliced to `limit` (`0` = all) and **shuffled** (`shuffle` in `src/shared/utils.ts`, Fisher–Yates) before being transformed into domain entities (`XMLMake`) via `class-transformer`. Because of the shuffle, every run processes a random subset of makes - handy for exercising different data on consecutive runs.
4. Makes are persisted to SQLite (`makes` table).
5. A **single** "ingestion" job is enqueued on the `ingestion` queue (`jobId: vehicles-ingestion`, `attempts: 1`).
6. `IngestVehicleJobProducer` (worker on the `ingestion` queue) reads **all** makes from the DB and enqueues one "process-item" job per make on the `vehicles_queue` - chunked in batches of 100 `addBulk` calls, deduplicated by `jobId: vehicles-for-make-{id}`, `attempts: 3`, exponential backoff, `removeOnFail: 100` kept for debugging. Enqueue/load errors are logged and swallowed; re-triggering ingestion is the retry path.
7. `IngestVehicleDataProcessor` workers (concurrency 5, rate-limited to 5 jobs/sec) fetch `GetVehicleTypesForMakeId/{id}?format=xml` for each make, transform to `XMLVehicleType`, and link them via `makeRepository.saveVehicleTypes`. Types are reused across makes: re-linking an existing type only updates the `make_vehicle_types` join table - no duplicate `vehicle_types` rows are created.
8. Transformed data is queryable through the GraphQL endpoint.

All XML->JSON transformation lives in `src/vehicules/infrastructure/transform/xml.ts` and is fully unit-tested with mocked API calls.

## Error Handling

- **Error taxonomy** (`src/vehicules/domain/errors.ts`), all extending `IngestionError` with a machine-readable `code` and optional `cause`/`context`:
  - `VehicleDataSourceError` (`VEHICLE_DATA_SOURCE_ERROR`) - network/API failures.
  - `XmlParseError` (`XML_PARSE_ERROR`) - malformed XML.
  - `TransformationError` (`TRANSFORMATION_ERROR`) - XML to JSON mapping failures.
  - `PersistenceError` (`PERSISTENCE_ERROR`) - datastore insertion failures.
- **Queue resilience**: the trigger job runs once (`attempts: 1`); the per-make jobs it fans out retry up to 3 times with exponential backoff (3s base) and are deduplicated via stable `jobId`s. Failed `addBulk` enqueues are logged and swallowed by the producer - re-run `POST /internal/vehicles/ingestion` to recover.
- **External API pressure**: worker concurrency (5) and a rate limiter (5 req/s) keep requests conservative against the public API.
- **Process-level safety**: `unhandledRejection` and `uncaughtException` are logged and terminate the process with a non-zero exit; NestJS shutdown hooks (`app.enableShutdownHooks()`) log orderly startup/shutdown.

## Logging

- **Winston** via `nest-winston`, structured **JSON** logs.
- Level configurable through `LOG_LEVEL` (default `debug` in development).
- Explicitly logged:
  - API request failures (data-source errors).
  - Transformation errors with context (make id, record counts).
  - Queue/job failures with `makeId`, `jobId`, `attemptsMade`.
  - Startup and shutdown events, unhandled rejections/exceptions.
- GraphQL requests are observed by `src/shared/graphql-logger.plugin.ts` (`LoggingPlugin`).

## Configuration

- Config lives in `src/config/`: `app.ts`, `database.ts`, `ingestion.ts`, registered via `@nestjs/config` `registerAs` namespaces (`app.*`, `database.*`, `ingestion.*`).
- Env files selected by `NODE_ENV` (`.env.development`, `.env.test`, `.env.production`, …).
- **Validated at startup** by `src/config/env.validation.ts` (class-validator) - the process refuses to boot with missing/invalid variables.
- Reasonable defaults exist for Redis host/port, records-to-process, and NODE_ENV.

## Testing

```bash
# unit tests
pnpm test

# watch mode
pnpm test:watch

# test coverage
pnpm test:cov

# end-to-end
pnpm test:e2e

# lint
pnpm lint

# format
pnpm format
```

- Unit tests mock the external NHTSA API and cover all XML->JSON transformation logic.
- The e2e suite (`.e2e-spec.ts`) exercises GraphQL serving
- Coverage output is written to `coverage/`.

## Project Structure

```
db/
  datasource.ts          # TypeORM datasource for migrations
  migrations/            # SQL migrations
src/
  config/                # env validation + config namespaces
  vehicules/
    application/         # ingestion service, job producer, queue worker
    domain/              # entities, ports, error taxonomy
    infrastructure/
      gql/               # resolvers, object types, dataloader
      http/              # controllers, NHTSA data source
      persistence/       # TypeORM entities + repositories
      transform/         # XML -> JSON transformation
    vehicules.module.ts
  shared/                # logger module, GraphQL logging plugin, utils (shuffle)
  app.module.ts          # root module
  main.ts                # bootstrap
test/
  gql/graphql.e2e-spec.ts
  helpers/factories.ts
Dockerfile
docker-compose.yml
devenv.nix / devenv.yaml / .envrc   # optional Nix devenv
```
## Addional Notes

This challenge also comes with a frontend part that can be found in the following [codesanbox](https://codesandbox.io/p/devbox/fe-assessment-8kg443). For some reason, sometimes the graphql queries are not intercept by the service worker which causes mutation to return 404. You can find _possible solutions_ in the codesanbox README