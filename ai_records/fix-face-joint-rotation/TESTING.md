# Testing Strategy – Fix face joint snapping with rotated reference part

## Testing Strategy

- Extended the existing `apps/web/tools/run-face-joint-tests.ts` harness to cover:
  - A baseline face–face snap where both parts have zero rotation.
  - A scenario where the reference part has a non-zero rotation (e.g., 30° around Y) and the moving part is initially offset, verifying that after `applyJointToParts` the two planes are coincident in world space with opposing normals.
- Kept the existing transform propagation harnesses unchanged to validate that the face joint math continues to behave correctly when snaps are wrapped in propagation.

## Tooling

- Bun-based harnesses:
  - `bun apps/web/tools/run-face-joint-tests.ts`
  - `bun apps/web/src/services/harness/test-transform-propagation.ts` (regression check)

## Automation

- Harnesses are run manually during development; they can be wired into a broader `bun test` or CI flow later.

## If No Automated Tests Are Added

- Not applicable; automated tests were updated/added to cover the rotated reference-part scenario.
