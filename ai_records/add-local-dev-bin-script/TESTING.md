# Testing Plan – Add Local Dev Bin Script

## Testing Strategy

- Manual verification:
  - From the repo root, run `bin/local-dev.sh` and confirm that:
    - The command resolves to the repo root.
    - The web app dev server starts successfully (equivalent to `bun run web:dev`).

## Tooling

- Existing tooling only:
  - `mise` for installing Bun as described in the root README.
  - `bun` to run the underlying `web:dev` script.

## Automation

- No additional automated tests are planned for this effort; behavior is a thin
  wrapper around existing scripts and is sufficiently covered by manual use.

