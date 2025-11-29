# Testing – Per-Part Transforms and Focus

## Testing Strategy

- Add or extend front-end tests where practical is limited in this effort; we
  will rely primarily on manual verification in the running web app.
- Focus on verifying that:
  - Newly imported parts appear at the expected default transform (origin,
    no rotation).
  - Editing transform controls updates the visual position/rotation of the
    selected part.
  - The "Frame selected part" action recenters the camera on the selected part
    without breaking orbit controls.

## Tooling

- Use the existing Bun-based tooling for the web app:
  - `bun install` in `apps/web` (if dependencies are not already installed).
  - `bun run dev` to manually exercise the UI.

## Automation

- There is no existing automated test harness for React components in this app
  yet. Introducing a full test stack (e.g., Vitest + Testing Library) is out of
  scope for this effort.
- Future efforts can add automated UI tests once the core workflows (imports,
  transforms, connectors) stabilize.

## Rationale for No New Automated Tests

- This effort primarily touches interactive UI and Three.js behavior, which is
  more cumbersome to test automatically without prior test infrastructure.
- The risk is acceptable for now, and we will mitigate it with targeted manual
  smoke testing:
  - Import a small STL.
  - Adjust transforms and observe changes.
  - Use "Frame selected part" and confirm the part is centered and visible.

