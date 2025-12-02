# Propagate connected-part transforms (except active joint)

## Title
Propagate transforms to connected parts while isolating active joint fit

## Problem Statement

Currently, when a user transforms a part (translate/rotate, including via snap-to-joint), only that part's transform is updated. For assemblies where multiple parts are connected by joints, adjusting the transform of one part to tweak the fit of a given joint can unintentionally change the fit of other joints that involve that part, because their relative transforms are not preserved. The desired behavior is: when the user adjusts a part while focusing on a specific active joint, any transform applied to that part should also be propagated to other parts that are connected to it via joints, **except** across the active joint, so that the active joint's relative fit can be adjusted without disturbing other joints.

## Constraints & Assumptions

- The existing joint model and `activeJointId` remain the source of truth for which joint is currently being edited/snapped.
- Transform propagation applies to all user-driven part transforms (manual translate/rotate, numeric inputs, etc.) and to snap-to-joint operations.
- If there is no active joint involving the edited part, behavior falls back to the current semantics: only the edited part moves.
- Joint application and transform math should continue to be centralized in the existing service modules (`jointCalculations`, `transformUtilities`) and not re-embedded in React components.
- Transform propagation must be deterministic and free of cycles: connected components may include many parts and joints, and the algorithm should avoid infinite recursion or conflicting updates.
- Snap-to-joint flows should honor the same propagation semantics as manual transforms: adjusting for the active joint should not disturb the fit of any other joints.
- Project persistence (IndexedDB snapshots) should remain backward compatible; we will not change the stored shape of parts, connectors, or joints for this effort.

## Proposed Approach

1. Define a graph view over parts and joints
   - Treat each part as a node and each joint as an undirected edge between the two connected parts.
   - Build a utility that, given a `rootPartId` and an optional `excludedJointId`, returns the connected component of parts reachable from the root without crossing the excluded joint.

2. Define propagation semantics for part transforms
   - When a user applies a transform to a part while a given joint is active, compute the delta transform (relative to the part's current transform) that is being applied.
   - Apply this same delta transform to all other parts in the connected component reachable from the edited part when traversing all joints **except** the active joint.
   - Leave the part on the other side of the active joint (and any graph reachable only via that joint) unchanged, so the relative fit of the active joint can be adjusted.

3. Integrate with manual part transforms
   - Update the per-part transform handlers (translate/rotate) to:
     - Determine the current `activeJointId` (if any) and identify the joint's two parts and the "fixed" side (the part opposite the edited part).
     - Use the graph helper to find all parts connected to the edited part while excluding traversal across the active joint.
     - Apply the delta transform to the edited part and all other reachable parts.

4. Integrate with snap-to-joint behavior
   - Define the "driven" part for snapping as the currently selected part; the other part in the joint remains the fixed side.
   - When performing snap-to-joint for the active joint, treat the resulting transform applied to the driven part as a delta and propagate it to all parts connected via other joints, just like manual transforms.
   - Ensure that snapping still uses the existing joint-solving math and only the propagation wrapper changes which parts receive the computed delta transform.

5. Testing and validation
   - Extend or add service-level tests for the new graph and propagation helpers to cover:
     - Single joint between two parts (propagates everything except across the active joint).
     - Chains and trees of joints where the active joint is in the middle.
     - Cases with no active joint involving the edited part (fall back to current behavior: only the edited part moves).
   - Add or update snap harness tests to verify that snap-to-joint updates only the intended connected parts and leaves the opposite side of the active joint unchanged.

## Risks / Open Questions

- Performance: building the connectivity graph on each transform may be acceptable for v1, but we should watch for potential performance issues on large assemblies.
- UX edge cases: when there is an active joint that does not involve the edited part, we will treat it as irrelevant for propagation and use the fallback behavior (only the edited part and its unbroken connected component move).

Status: Approved by user on 2025-12-02.
