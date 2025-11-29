# Setup Build Tooling and Basic Scaffold

## Problem Statement

This repository currently only contains AI workflow metadata and no actual project
tooling or source layout. To make it usable for future application development,
we need a minimal but opinionated foundation:

- Standardized way to install and pin core tools (starting with `bun`).
- A basic directory structure that can grow into real applications and shared libraries.
- Clear documentation so future efforts can build on consistent conventions.

This effort focuses on bootstrapping tooling and filesystem structure, not on
shipping any product features.

## Constraints & Assumptions

- The repo uses the AI workflow defined in `AGENTS.md` and all work for this
  effort will be tracked under `ai_records/setup-build-tooling-and-scaffold/`.
- `bun` is the primary JavaScript / TypeScript runtime and task runner.
- Python code (when it appears) should use `uv` for dependency management and
  task execution, but this effort will not introduce Python packages yet.
- We will assume `mise` is available on the developer machine and can be used
  to manage tool versions via `.mise.toml`.
- We will keep the initial scaffold intentionally minimal:
  - No opinionated framework (e.g., Next.js, Remix) yet.
  - No CI/CD configuration yet.
  - No production build pipeline yet—only enough to run simple scripts.

## Proposed Approach

1. **Add repo-level tooling configuration**
   - Introduce `.mise.toml` pinning at least:
     - `bun` (matching a known-good version, initially the one available locally).
     - A placeholder Python version for future `uv` usage.
   - Document basic usage in the root `README.md` (how to install tools and run
     simple commands).

2. **Create minimal source and tooling directories**
   - `apps/` – for future runnable applications (e.g., web UI, API).
   - `packages/` – for future shared libraries or modules.
   - `tools/` – for helper scripts and developer tooling.
   - Add short `README.md` files in each to explain intent and expected usage.

3. **Add a tiny Bun-driven starter**
   - Add a root-level `package.json` configured for Bun:
     - Mark the repo as `private`.
     - Provide placeholder scripts (e.g., `dev`, `test`) that currently run a
       simple TypeScript or JavaScript entrypoint.
   - Add a minimal `src/` directory with `src/index.ts` or `src/index.js` that
     logs a startup message when run with Bun.
   - Optionally add a basic `tsconfig.json` if we adopt TypeScript immediately.

4. **Document conventions**
   - In the root `README.md`, describe:
     - Tooling expectations (Bun, `mise`, future `uv`).
     - Directory layout and how future efforts should place code.
   - Note any deliberate deferrals (framework choice, testing stack, CI).

## Risks / Open Questions

- **Monorepo vs. single app**: This scaffold nudges toward a lightweight
  monorepo (`apps/`, `packages/`), but we may later decide the project should be
  a single application. If so, we may collapse or repurpose directories.
- **TypeScript adoption**: This plan assumes we probably want TypeScript, but it
  is not strictly required for the first Bun script. We should confirm:
  - Do we want to commit to TypeScript from day one?
- **Testing stack**: This effort does not introduce a testing framework yet.
  We should decide in a later effort whether to use Bun’s built-in test runner
  or another tool.
- **Org-level conventions**: If there are existing organizational standards
  (linting, formatting, directory naming), we may need to adjust this scaffold
  to align with them.

## Questions for the User

- Are you comfortable with a lightweight monorepo-style layout (`apps/`,
  `packages/`, `tools/`) for now?
- Do you want TypeScript as the default from day one, or should we keep the
  starter script as plain JavaScript until more requirements are known?
- Are there any must-have tools or conventions (e.g., specific linters,
  formatters, or CI providers) that we should bake into this initial scaffold,
  or is it better to keep them out of this first effort?

