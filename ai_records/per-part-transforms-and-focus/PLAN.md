# Effort: Per-Part Transforms and Focus

## Problem Statement

The current web app can import STL files and list them as parts, but all parts
are rendered at the origin with no per-part transforms or camera framing
controls. Users cannot reposition or rotate parts in the scene, which blocks
the core workflow of assembling multipart models and also prevents meaningful
inspection of individual parts.

## Constraints & Assumptions

- This effort focuses on interactive transforms only (translate and rotate);
  scaling and any connector/joint logic are out of scope.
- Transforms should be represented in a way that can be serialized in future
  efforts (e.g., for project save/load), even though persistence is not part
  of this effort.
- The implementation should extend the existing `Part` model and viewport
  wiring in `apps/web` without introducing a complex global state solution.
- Camera framing will be limited to a simple "frame selected part" behavior,
  not a full camera/bookmark system.

## Proposed Approach

1. Extend the `Part` model in `apps/web/src/parts.ts` to include a
   serializable transform (position and rotation as numeric fields).
2. Update the `Viewport3D` component so that, when it creates meshes for
   parts, it applies each part's transform to the corresponding mesh.
3. Introduce UI for editing the transform of the currently selected part:
   - Simple controls (e.g., numeric inputs) for position (x, y, z).
   - Simple controls for rotation, expressed in degrees around the x, y, and z
     axes.
4. Add a "Frame selected part" action that:
   - Computes a bounding box for the selected part's mesh.
   - Repositions the orbit controls target and camera distance so the part is
     centered and reasonably framed.
5. Keep the new behavior minimal but structured so future efforts (connectors,
   joints, persistence) can build on the same `Part` and viewport concepts.

## Risks / Open Questions

- Exact UX for transform editing: simple numeric inputs may be less discoverable
  than gizmos, but are much easier to implement in this effort.
- Camera framing heuristics may be naive for very large or very small parts,
  but should be sufficient as a starting point.
- Representing rotation in degrees for the UI while applying it in radians in
  Three.js requires careful conversion to avoid confusion or drift.

## Status

- Status: Approved by user on 2025-11-29.

