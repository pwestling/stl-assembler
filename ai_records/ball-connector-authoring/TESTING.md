# Testing Plan – Ball Connector Authoring

## Testing Strategy

- Add focused, non-React tests for the sphere-fitting logic:
  - Given a set of ideal points sampled from a known sphere, verify that the
    fitted center and radius are within a small tolerance of the ground truth.
  - Include a small number of noisy or slightly perturbed points to ensure the
    fitter is reasonably robust.
- Add tests for any standalone utility used for projecting/raycasting from
  screen coordinates into 3D space (if factored out and testable without a
  full Three.js scene).
- Rely primarily on manual testing for the viewport and UI integration:
  - Run the web app and:
    - Import one or more sample STLs.
    - Enter “Add ball connector” mode and click several points on a roughly
      spherical joint area.
    - Confirm that a connector is created, rendered as a gizmo at the expected
      location, and appears in the connectors list.
    - Verify that selecting a connector in the list highlights it in the
      viewport and that deleting a connector removes its gizmo.
    - Verify that moving a part via its transform controls also moves its
      connectors appropriately.

## Tooling

- Reuse the existing `apps/web` toolchain:
  - Add small TypeScript unit tests (or a minimal test harness script) for the
    sphere-fitting utility and related math helpers.
  - Continue using the existing dev server for manual verification.

## Automation

- If helpful, add a simple script under `apps/web/tools/` that:
  - Constructs synthetic point sets and runs the sphere-fitting logic,
    printing residuals and basic diagnostics.
  - Can be executed via a Bun script (e.g., `bun run tools/run-sphere-fit-tests.ts`)
    to provide a quick sanity check without spinning up the full UI.

