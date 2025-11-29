# Testing Plan – STL Import and Part List

## Testing Strategy

- Add focused tests for the STL parsing utility:
  - Verify that a small, known-good binary STL buffer produces a geometry with
    the expected triangle count and basic properties.
  - Verify that a small, known-good ASCII STL string/ buffer produces a
    geometry with the same expected properties.
- For the React/Three.js integration, rely primarily on manual testing:
  - Run the web app, import one or more sample STLs, and confirm that:
    - Parts appear in the sidebar list with appropriate names.
    - Corresponding meshes appear in the viewport.
    - Selecting a part in the list visibly highlights or otherwise distinguishes
      it in the viewport.

## Tooling

- Use the existing `apps/web` tooling:
  - Unit tests (if added) via the configured test runner in `apps/web` (or
    add a small test harness if needed).
  - Manual verification by running the dev server.

## Automation

- If a test harness already exists for `apps/web`, integrate STL parser tests
  into that harness.
- Otherwise, keep automated testing minimal for this effort and document that
  most verification is manual through the running app.
