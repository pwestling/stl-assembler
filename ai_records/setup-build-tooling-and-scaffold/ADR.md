# ADR – Setup Build Tooling and Basic Scaffold

## ADR 1 – Use Bun as Primary JS/TS Runtime

**Context**

We need a modern, fast JavaScript/TypeScript runtime and task runner for this
project. The user explicitly mentioned Bun as a desired tool.

**Options Considered**

1. **Bun**
   - Pros: Very fast, batteries-included (test runner, bundler), simple DX,
     first-class TypeScript support.
   - Cons: Ecosystem is newer than Node.js; fewer battle-tested integrations.

2. **Node.js + npm/pnpm**
   - Pros: Mature ecosystem, widely adopted, many examples and templates.
   - Cons: Slower startup and tooling; requires more separate tools for tests,
     bundling, etc.

3. **Deno**
   - Pros: Secure by default, TypeScript-first, built-in tooling.
   - Cons: Less common in typical web app stacks; may not match user’s existing
     tooling.

**Decision**

We will adopt **Bun** as the primary JavaScript/TypeScript runtime and task
runner for this repository.

**Consequences**

- Future JavaScript/TypeScript efforts should default to Bun for scripts, dev
  servers, and tests.
- We will favor Bun-compatible tooling and libraries.
- If we later need Node-specific APIs or tools, we may introduce Node as a
  secondary runtime, but Bun remains the default.

## ADR 2 – Introduce a Lightweight Monorepo Layout

**Context**

We need a directory structure that can support one or more applications and
shared code, while remaining simple for now.

**Options Considered**

1. **Single `src/` at repo root**
   - Pros: Very simple.
   - Cons: Becomes awkward if we add multiple apps or services later.

2. **Monorepo-style layout: `apps/`, `packages/`, `tools/`**
   - Pros: Scales well to multiple apps and shared libraries; clear separation
     of concerns.
   - Cons: Slightly more complex at the very beginning.

3. **Framework-specific layout (e.g., Next.js, Remix)**
   - Pros: Strong conventions if we already know the framework.
   - Cons: Locks us into a framework choice too early; conflicts with the goal
     of a minimal, framework-agnostic scaffold.

**Decision**

We will use a **lightweight monorepo-style layout**:

- `apps/` – application entrypoints.
- `packages/` – shared libraries.
- `tools/` – developer tooling and scripts.

We will also keep a small `src/` directory at the root for a Bun starter script
to avoid over-complicating the initial setup.

**Consequences**

- Future efforts should place new runnable apps under `apps/` and shared code
  under `packages/`.
- The initial Bun starter under `src/` can later be moved into `apps/` once we
  decide on the first real application’s shape.

