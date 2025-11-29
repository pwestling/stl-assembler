# `tools/` – Developer Tooling

This directory is for scripts and tooling that support development, testing, or
operations, such as:

- Code generation scripts.
- One-off maintenance or migration scripts.
- Local development helpers (e.g., seeding data, syncing fixtures).

Conventions:

- Prefer Bun or Python (with `uv`) for scripting.
- Keep tooling scripts small and focused; if something grows complex, consider
  promoting it to a proper package under `packages/`.

