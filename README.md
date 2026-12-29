# mini-devin

Distributed task processing demo built as a Turborepo monorepo with Bun, Express, BullMQ, and Redis.

## What's inside

### Apps

- `apps/api` — Express HTTP server. Accepts task creation requests (`POST /api/v1/task`) and task status lookups (`GET /api/v1/:taskId/task`). Stores task metadata in Redis and enqueues jobs for processing. Exposes `GET /health`.
- `apps/worker` — Job processor that consumes tasks from Redis queues (`agent:waiting` → `agent:processing`) and executes them with idempotency, lease renewal, and graceful shutdown. Also includes BullMQ workers for `agent-task` and `report-task` queues plus recovery/DLQ/lease scripts.
- `apps/architecture` — Architecture documentation and diagrams.

### Packages

- `@repo/redis` — Shared Redis client wrapper (`ioredis`).
- `@repo/ui` — Shared React component library.
- `@repo/eslint-config` — ESLint configurations (Next.js, React).
- `@repo/typescript-config` — Shared TypeScript config templates.

## Getting started

Requires [Bun](https://bun.com) (v1.4.4+) and a running Redis instance.

### Install dependencies

```sh
bun install
```

### Configure

Set the following environment variables (there is no `.env.example` committed, so create your own `.env` or export them in your shell):

| Variable | Description |
|----------|-------------|
| `PORT` | Port for the API server (`process.env.PORT`) |
| `REDIS_URL` | Redis connection URL (e.g. `redis://localhost:6379`) |

### Run everything

Start both the API and worker in development mode:

```sh
bun run dev
```

This runs `turbo run dev` across the workspaces (`turbo.json` defines `dev` as a persistent, uncached task).

### Run a single app

```sh
# API only
npx turbo run dev --filter=api

# Worker only
npx turbo run dev --filter=worker
```

### Type check

```sh
bun run check-types
```

### Lint

```sh
bun run lint
```

### Build

```sh
bun run build
```

### Format

```sh
bun run format
```

## How it works

1. **Client sends a task** → `POST /api/v1/task` with `{ prompt, taskType? }`.
2. **API stores the task** in Redis under `task:<id>` with status `pending` and pushes the id to the `agent:waiting` list.
3. **Worker picks up the task** using `BLMOVE` from `agent:waiting` to `agent:processing`, then runs it through `processTask` with idempotency guards and lease renewal.
4. **Task completes** → status is updated to `completed` in Redis.
5. **Query status** → `GET /api/v1/:taskId/task` returns the stored task record.

BullMQ is also wired up (`agent-task` and `report-task` queues) for flow-based report generation with child jobs (`analyze-frontend`, `analyze-backend`, `analyze-database`).

## Project layout

```
mini-devin/
├── apps/
│   ├── api/           # Express API server
│   ├── worker/        # BullMQ / Redis job processor
│   └── architecture/  # Architecture docs & diagrams
├── packages/
│   ├── @repo/redis/        # Redis client wrapper
│   ├── @repo/ui/           # React component library
│   ├── @repo/eslint-config/# ESLint configs
│   └── @repo/typescript-config/ # TS config templates
├── turbo.json             # Turborepo pipeline config
├── package.json           # Root workspace config
└── README.md
```

## Learn more

- [Turborepo](https://turborepo.dev/)
- [BullMQ](https://docs.bullmq.io/)
- [Bun](https://bun.com/)
- [Express](https://expressjs.com/)
