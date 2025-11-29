# TESTING – Scaffold Web App with Three.js Viewport

## Testing Strategy

This effort focuses on creating the initial web app shell and 3D viewport, with
very little domain-specific logic. The testing strategy will therefore be
lightweight:

- **Manual smoke tests** for this effort:
  - Start the dev server (e.g., `bun run web:dev` or similar).
  - Load the app in a supported desktop browser.
  - Verify that:
    - The page renders without errors.
    - A header or basic UI shell is visible.
    - The 3D viewport area shows a simple placeholder object (e.g., axes or
      cube).
    - Orbiting, panning, and zooming the camera work and feel responsive.

- **Automated tests (deferred)**:
  - This effort will not introduce a full automated test setup.
  - A follow-up effort should:
    - Decide on a test stack (likely Vitest + React Testing Library).
    - Add at least one basic test that renders the root React component and
      asserts that the viewport container is present.

## Tooling

- Dev server and build:
  - Vite (or similar) for React + TypeScript app development.
  - Bun to run package scripts.

- Future testing tooling (not implemented in this effort):
  - Vitest for unit/component tests.
  - React Testing Library for DOM-level assertions.

## Automation & CI

- No CI integration will be added in this effort.
- Once automated tests are introduced, a separate effort should:
  - Wire test commands into the CI pipeline.
  - Define which test suites must pass for merges.

## Rationale for Limited Automated Tests

- The primary purpose of this effort is to stand up a working app skeleton and
  viewport infrastructure, not to implement complex behavior.
- Introducing and configuring a full test stack would add overhead and is
  better handled in a dedicated, follow-up effort focused on testing.

