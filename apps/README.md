# `apps/` – Applications

This directory is reserved for runnable applications built in this repository,
for example:

- Web frontends.
- HTTP or RPC APIs.
- Background workers or cron-style jobs.

Conventions:

- Each app should live in its own subdirectory, e.g. `apps/web`, `apps/api`.
- Shared code should live under `packages/` rather than being duplicated across
  apps.

