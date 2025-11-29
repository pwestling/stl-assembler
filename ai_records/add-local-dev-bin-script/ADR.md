# ADR – Local Dev Bin Script

## Decision – How to Expose a Local Dev Entry Point

- **Context**
  - Developers need an easy, memorable way to start the main web application
    during development without recalling the exact Bun command.
- **Options Considered**
  - Rely solely on `bun run web:dev` (documented in README).
  - Add a `bin/local-dev.sh` wrapper that calls `bun run web:dev`.
  - Introduce a more complex CLI tool under `tools/` to orchestrate dev tasks.
- **Decision**
  - Add a lightweight `bin/local-dev.sh` wrapper that simply resolves the repo
    root and calls `bun run web:dev`.
- **Consequences**
  - Starting the dev server becomes a single, memorable command.
  - The script remains thin and easy to maintain because it delegates to
    existing package.json scripts.
  - Future dev-task orchestration can still be added separately under `tools/`
    if needed.

