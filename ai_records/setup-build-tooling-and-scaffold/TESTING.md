# TESTING – Setup Build Tooling and Basic Scaffold

## Scope of This Effort

This effort primarily introduces:

- Tooling configuration (e.g., `.mise.toml`).
- Directory scaffolding (`apps/`, `packages/`, `tools/`, `src/`).
- A minimal Bun-powered starter script.

No production features or complex logic are introduced in this effort.

## Testing Strategy

### Automated Tests

- We will not introduce a full automated test stack (e.g., Bun test runner) as
  part of this initial scaffold to keep the effort small and focused.
- Once real application logic is added, a follow-up effort should:
  - Decide on a testing framework (likely Bun’s built-in test runner).
  - Add basic unit and/or integration tests for the first feature.

### Manual / Smoke Tests

For this effort, manual validation is sufficient:

1. **Tooling check**
   - Run `bun --version` at the repo root to verify that Bun is available.

2. **Starter script check**
   - Run `bun run src/index.ts` (or `.js`, depending on the final choice) and
     confirm it prints the expected startup message.

3. **Directory presence**
   - Confirm that `apps/`, `packages/`, and `tools/` directories exist and
     contain their respective `README.md` files describing intended usage.

## Future Testing Considerations

- Once the first real app is created (e.g., `apps/web` or `apps/api`), we
  should:
  - Add at least one automated test to exercise the primary entrypoint or key
    behavior.
  - Decide on any linting / formatting tools and how they integrate into the
    test or CI pipeline.
