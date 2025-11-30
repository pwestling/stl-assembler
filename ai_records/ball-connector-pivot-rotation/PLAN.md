# Effort: Ball Connector Pivot Rotation

## Problem Statement

Right now, part rotation in the Transform panel is applied around the part’s origin. For parts that have a ball connector, this makes it difficult to pose pieces while keeping the ball seated in a socket: rotating the part causes the ball to orbit around the origin instead of rotating the rest of the part around the ball itself.

We want parts that have a ball connector to rotate around the center of (a) ball connector instead of the part’s origin, so that once a ball is snapped into a socket, subsequent rotations keep the ball’s center fixed in world space.

## Constraints & Assumptions

- The current domain model (`Part`, `Connector`, `Joint`) and Three.js rendering should be reused; no large refactors to the geometry pipeline.
- Rotation editing continues to be driven by the numeric X/Y/Z degree inputs in the Parts panel; no new gizmo UI is introduced in this effort.
- Connectors remain authored and stored in the part’s local coordinate space, as today.
- When a part has no ball connectors, its rotation continues to use the part origin as the pivot.
- When a part has one or more ball connectors:
  - Rotation should always pivot around a ball connector center, even if the part is not currently snapped into a joint.
  - The pivot ball is chosen as the currently selected ball connector on that part (if any), otherwise the first ball connector on that part.
- Joint snapping logic (`applyJointToParts`) continues to compute ball positions based on connector geometry and part transforms; this effort should not change joint data structures.

## Proposed Approach

- Add a small helper around the existing `onChangePartTransform` flow in `App.tsx` that, when a rotation change is requested for a part that has at least one ball connector, adjusts the part’s position so that the world-space position of the chosen ball connector remains fixed while applying the new rotation.
- Pivot selection rules:
  - If the part has a ball connector that matches the current `selectedConnectorId`, use that as the pivot.
  - Otherwise, use the first ball connector on that part.
  - If no ball connector is found, fall back to the existing behavior (rotation around part origin).
- Implementation details:
  - Compute the ball connector center in the part’s local coordinates.
  - Compute the ball center’s world-space position from the current transform (old rotation + position).
  - Apply the new rotation, and solve for a new part position such that the ball center’s world-space position stays the same.
  - Keep translation-only updates (position inputs) behaving exactly as they do today.
- Keep the existing joint snapping flow intact so that:
  - Snapping a ball to a socket still positions the ball center correctly using `applyJointToParts`.
  - Subsequent rotations of the ball part use the chosen ball as pivot, so the jointed ball stays in place while the rest of the part moves.
  - The pivot behavior is the same regardless of whether the ball is currently in an active joint.

## Risks / Open Questions

- Performance: the extra vector math per rotation edit should be negligible, but we should still keep the helper tight and localized to `App.tsx`.

Status: Approved by user on 2025-11-30.

