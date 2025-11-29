# starting_out

This repository is being bootstrapped with a minimal, tool-focused scaffold so
future efforts can add real applications and libraries on a solid foundation.

The initial goals are:

- Standardize core tooling (Bun, Python) via `mise`.
- Provide a simple directory layout that can grow into one or more apps.
- Offer a tiny Bun-powered starter script you can run immediately.

## Tooling

- **mise** – manages tool versions defined in `.mise.toml`.
- **Bun** – primary JavaScript/TypeScript runtime and task runner.
- **Python + uv** – reserved for future Python work; `uv` will be used for
  dependency management and running Python commands/tests.

To install the pinned tools (assuming you have `mise` installed):

```sh
mise install
```

This will install:

- `bun` at the version specified in `.mise.toml`.
- A compatible `python` version for future `uv` usage.

## Directory Layout

This effort introduces a lightweight monorepo-style layout:

- `apps/` – future runnable applications (web UI, API, etc.).
- `packages/` – future shared libraries and modules.
- `tools/` – helper scripts and developer tooling.
- `src/` – a minimal Bun starter script (created as part of this effort).

Future efforts should prefer:

- Putting new applications under `apps/`.
- Placing shared code under `packages/`.
- Keeping one-off tooling and scripts under `tools/`.

## Running the Starter Script

Once Bun is installed, you will be able to run the starter script with:

```sh
bun run src/index.ts
```

or, using the package script (defined in `package.json`):

```sh
bun run dev
```

Both should print a simple message confirming that the toolchain and scaffold
are wired up correctly.

## Running the Web App

This repository now includes a React + TypeScript web application under
`apps/web` that will host the STL Joint Assembler UI.

To install dependencies for the web app:

```sh
cd apps/web
bun install
```

To start the development server:

```sh
bun run dev
```

From the repository root, you can also use the helper scripts:

```sh
bun run web:dev
```

Additional scripts:

- `bun run web:build` – build the web app for production.
- `bun run web:preview` – preview the production build locally.

## Convenience: `bin/local-dev.sh`

For a quick, memorable way to start the main web application from the repo
root, you can use the provided helper script:

```sh
./bin/local-dev.sh
```

This script:

- Resolves the repository root based on its own location.
- Checks that `bun` is available on your `PATH` (installed via `mise` as
  described above).
- Invokes the existing `web:dev` script (`bun run web:dev`) so you get the same
  development server behavior without needing to remember the exact command.
