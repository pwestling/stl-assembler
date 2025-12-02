# ADR – Propagate Connected-Part Transforms (Except Active Joint)

## Context

Users want to adjust the fit of a specific joint between two parts without disturbing the fit of any other joints in the assembly. Today, editing a part's transform or snapping a joint only updates the directly edited part, so changing one joint can easily misalign others that share the same part. Recent efforts introduced multi-joint lifecycle management and an `activeJointId`, making it natural to define behavior in terms of "the currently active joint".

## Decision 1 – Use a part–joint connectivity graph

We model parts and joints as a graph where parts are nodes and joints are undirected edges. For any transform operation, we compute the connected component of parts reachable from the edited part while forbidding traversal across the active joint (if any). This gives a clear, deterministic set of parts to receive propagated transforms: everything on the same side of the active joint as the edited part.

### Consequences

- The algorithm is conceptually simple and can handle arbitrary joint topologies (chains, trees, small cycles) as long as we guard against infinite traversal.
- It is straightforward to reason about which parts move together: all parts reachable from the edited part via joints other than the active joint.

## Decision 2 – Propagate rigid-body deltas, not absolute poses

Instead of recomputing absolute transforms for downstream parts independently, we compute a rigid-body delta transform representing the user's edit (or the snap result) and apply that same delta to each part in the connected component.

- For manual transforms, we:
  - Use the existing `applyPartTransform` helper to compute the edited part's new transform, including connector-pivot rotation behavior.
  - Derive a world-space 4×4 delta matrix `Δ = T_new · T_old^{-1}` from the edited part's before/after transforms.
  - Apply `Δ` to all parts on the same side of the active joint.
- For snap-to-joint, we:
  - Use `applyJointToParts` to compute the moving part's new transform for the active joint.
  - Derive the same kind of delta from that part's before/after transforms.
  - Apply the delta to all parts on the moving side of the active joint.

### Consequences

- We preserve existing local orientations and relative transforms between connected parts on the moving side.
- The opposite side of the active joint remains fixed, and the relative pose across that joint changes as intended.
- Manual transforms and snaps share one propagation mechanism, improving consistency and reducing duplication.

## Decision 3 – Behavior when there is no relevant active joint

When there is no active joint, or the active joint does not involve the edited part, we fall back to the previous behavior: only the edited part moves.

### Consequences

- Users can still perform global repositioning of individual parts without dragging along entire assemblies.
- The propagation logic activates only in the context of an active joint that actually involves the edited part, which matches the mental model of "tuning this joint".

Status: Approved and implemented as of 2025-12-02.
