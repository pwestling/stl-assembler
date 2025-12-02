# Fix face joint snapping with rotated reference part

## Problem Statement

Snapping face–face joints appears to ignore (or mis-handle) the transform of the part that serves as the fixed reference side. When the non-moving part has a non-zero rotation, snapping a face joint produces visibly incorrect alignment, but the snap looks correct after manually zeroing out that rotation. This suggests that `applyFaceFaceJoint` is not correctly accounting for the reference part's transform when computing the target plane and/or anchor position.

## Constraints & Assumptions

- The existing `FaceConnector` representation (plane in part-local space plus boundary samples) is correct and should not change.
- The face–face solver should:
  - Respect both parts' current transforms when computing world-space planes.
  - Produce a result where the moving face's plane is coincident with the reference face's plane (plus offset/slide/twist), regardless of either part's current rotation.
- Recent work on transform propagation and joint snapping should remain intact; this effort should focus on the core face joint math and its integration.

## Proposed Approach

1. Reproduce the bug in a small harness
   - Extend or add a Bun-based test harness that constructs two parts with face connectors, applies a non-zero rotation to the fixed part, and verifies that after `applyJointToParts` the two planes coincide in world space.
   - Confirm that the test currently fails, matching the observed in-app behavior.
2. Audit `applyFaceFaceJoint`
   - Carefully step through how it computes world-space normals and points for both faces, and how it constructs the rotation/translation for the moving part.
   - Look for places where the reference part's rotation or translation is omitted, double-applied, or mixed between local and world spaces.
3. Fix the face–face math
   - Adjust the solver so that the world-space target plane is computed from the fully transformed reference face, and the moving part's transform is solved in a way that is consistent with that target.
   - Ensure the solution is robust for arbitrary rotations on both parts.
4. Validate with harnesses
   - Re-run the new rotated-face test and existing face joint tests to ensure correctness across both rotated and unrotated scenarios.
   - Spot-check behavior in the app with rotated reference parts and non-zero offset/slide/twist.

## Risks / Open Questions

- There may be subtle ambiguities about which face is considered "A" vs. "B" in terms of outward normal directions and offset sign; fixes must preserve the existing user-visible conventions.
- Depending on the root cause, we may need to adjust how slide/twist are interpreted relative to the reference frame; any behavioral changes here should be kept minimal and well-tested.

Status: Draft plan; pending implementation.
