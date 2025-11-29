# `packages/` – Shared Libraries

This directory is for shared libraries and modules that can be used by multiple
applications in `apps/`.

Examples of what might live here:

- Domain models and validation logic.
- Shared UI component libraries.
- Utility functions and cross-cutting concerns.

Conventions:

- Each package should live in its own subdirectory, e.g. `packages/core`,
  `packages/ui`.
- Packages should avoid depending on specific apps in `apps/` to keep
  dependencies flowing one way: packages → apps.

