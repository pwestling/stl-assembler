# Multi-joint lifecycle UI – Testing Plan

## Testing Strategy

- Rely on existing Bun harnesses for transform and joint math to ensure snapping behavior remains correct.
- Manually verify UI behavior in the web app:
  - Creating multiple ball–socket and face–face joints between various connectors.
  - Connector-scoped lists show all joints touching each connector.
  - Selecting a joint from the connector list sets it as active; numeric controls operate on that joint only.
  - Clicking "Snap active joint" applies the currently active joint without inadvertently creating or modifying other joints.
- Optionally extend a small harness or log-based check to ensure multiple joints are preserved through project persistence round-trips.

## Tooling

- Use `bun`-based harnesses under `apps/web`:
  - `bun src/services/harness/test-transform-utilities.ts`
  - `bun tools/run-project-persistence-tests.ts`
  - `bun tools/run-face-persistence-tests.ts`
  - `bun tools/run-ball-pivot-tests.ts`
  - `bun tools/run-face-joint-tests.ts`

## Automation

- Run the harness scripts locally before completing the effort to confirm that math and persistence behavior remain sound.

## Execution Notes

- Ran the following Bun harness scripts under `apps/web` after refactoring joint creation and the Joints panel UI:
  - `bun src/services/harness/test-transform-utilities.ts`
  - `bun tools/run-project-persistence-tests.ts`
  - `bun tools/run-face-persistence-tests.ts`
  - `bun tools/run-ball-pivot-tests.ts`
  - `bun tools/run-face-joint-tests.ts`
- All harnesses completed successfully, confirming that:
  - Connector-based rotation pivots (including face connectors) still produce the expected transforms.
  - Project persistence correctly round-trips joints, selection, and `activeJointId`.
  - Ball-pivot and face-joint math remain consistent after the joint lifecycle changes.
