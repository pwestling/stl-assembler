# Add Joint Selection UI – Testing Plan

## Testing Strategy

- Add or extend unit tests around joint selection and snapping behavior in the service layer (where applicable), especially for "snap joint" actions that should only fire on explicit user commands.
- Add focused UI-level tests (React component tests or harness scripts) that verify:
  - Connectors show their associated joints when a part is selected.
  - Selecting a joint marks it as active and exposes its offset controls.
  - Changing joint-related dropdowns does not trigger snapping; clicking the snap button does.
- Add math/transform unit tests for the updated rotation behavior when a connector is selected, including:
  - Rotating around a ball connector center while keeping that point fixed in world space.
  - Rotating around a face connector's perpendicular axis through its center.

## Tooling

- Use the existing Bun/TypeScript test harnesses (and any established test runner) for service-level math and transform tests.
- For React/UI behavior, prefer the existing testing approach in this repo (if any); otherwise, add small harness scripts or light-weight component tests as appropriate.

## Automation

- Run the TypeScript/Bun tests via the existing package scripts (e.g., `bun test` or the project-specific test commands) before finalizing the effort.
- Where possible, keep tests fast and isolated so they can be wired into CI in the future.

## If No Automated Tests Are Added

- This effort should include at least some automated coverage for joint snapping and rotation math; skipping tests is only acceptable if we discover that no suitable test harness exists, in which case we will document manual testing steps here.

## Execution

- Ran `bun src/services/harness/test-transform-utilities.ts` to validate connector-based pivot math, including a new face-connector pivot case.
- Ran `bun tools/run-project-persistence-tests.ts` to confirm that `activeJointId` is serialized and deserialized correctly.
- Ran `bun tools/run-face-persistence-tests.ts` to ensure face connectors and joints (including the new state fields) round-trip through persistence.
- Ran `bun tools/run-ball-pivot-tests.ts` and `bun tools/run-face-joint-tests.ts` to confirm existing ball-pivot and face-joint behaviors remain unchanged.
