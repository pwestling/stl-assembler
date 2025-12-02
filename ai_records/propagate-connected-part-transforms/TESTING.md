# Testing Strategy – Propagate Connected-Part Transforms

## Testing Strategy

- Added a dedicated Bun harness for transform propagation under `apps/web/src/services/harness/test-transform-propagation.ts` that exercises:
  - Part–joint connectivity graph construction and traversal with an excluded joint.
  - Manual per-part transform propagation with and without an active joint, including a simple two-part joint and a three-part A–B–C chain where the active joint is in the middle.
  - Snap-to-joint behavior with propagation, validating that only the moving side of the active joint (and its connected component via non-active joints) is updated.
- Existing transform utility and joint calculation harnesses remain unchanged and serve as regression coverage for lower-level math.

## Tooling

- Bun-based TypeScript harnesses run directly via `bun`:
  - `bun apps/web/src/services/harness/test-transform-propagation.ts`

## Automation

- For now, transform propagation harnesses are run manually during development. They can be wired into a broader `bun test` or CI flow later if desired.

## If No Automated Tests Are Added

- Not applicable; this effort adds automated tests for the new propagation behavior and snap semantics.
