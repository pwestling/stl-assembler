# Effort: Add Local Dev Bin Script

## Problem Statement

Developers currently start the web application by invoking Bun scripts directly
(`bun run web:dev`). A small, repo-local CLI entry point would make it easier
to remember and standardize how to run the primary app during day-to-day
development.

## Constraints & Assumptions

- The script should be simple, portable, and work on typical macOS/Linux dev
  environments.
- It should defer to existing package.json scripts rather than duplicating the
  underlying commands.
- No additional tooling (beyond what is already described in README) should be
  required.

## Proposed Approach

1. Create a `bin/` directory at the repo root if it does not already exist.
2. Add a `bin/local-dev.sh` shell script that:
   - Assumes it is run from anywhere but resolves its own location and changes
     to the repository root.
   - Invokes the existing `web:dev` script via `bun run web:dev`.
   - Is marked executable and has a standard POSIX sh-compatible shebang.
3. Update the root `README.md` with a short section explaining:
   - That `bin/local-dev.sh` is the recommended entry point for running the web
     app during local development.
   - Any prerequisites (e.g., `mise install`, `bun install` in `apps/web`).

## Risks / Open Questions

- On non-POSIX environments (e.g., Windows without WSL), this script may not be
  directly usable; such environments are currently out of scope.

## Status

- Status: Approved by user on 2025-11-29 (adding a bin directory and script for local dev).

