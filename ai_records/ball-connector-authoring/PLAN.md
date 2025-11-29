# Effort: Ball Connector Authoring

## Problem Statement

The current web app can import STL parts, list them in a sidebar, edit
per-part transforms, and frame a selected part in the viewport. However, it
has no concept of connectors or joints, so users still need to rely on manual
positioning to align parts. This blocks the core “connector-driven assembly”
workflow described in the project spec, where users define joints (e.g., ball
connectors) and later snap compatible connectors together.

## Constraints & Assumptions

- This effort is limited to authoring and visualizing **ball connectors** only;
  sockets, pegs, holes, and joints/snap behavior are out of scope.
- Connector data will live entirely in client memory; project persistence and
  serialization of connectors will be handled in a future effort.
- The implementation should integrate with the existing `apps/web` React and
  Three.js structure without introducing a complex global state library.
- The initial sphere-fitting heuristic can be simple and tuned later as we
  gain experience with real models.
- UI changes should be minimal but structured so that additional connector
  types and joint creation can build on the same patterns.

## Proposed Approach

1. Introduce connector domain models in `apps/web`:
   - Define a `ConnectorType` enum or union (starting with `"ball"`).
   - Define a `Connector` interface that includes an id, label/name, `type`,
     associated `partId`, and fitted sphere properties (center and radius).
   - Extend the main app state to store a collection of connectors.
2. Add a basic connector authoring mode to the viewport:
   - Implement a “Add ball connector” mode that can be toggled from the UI.
   - In this mode, capture a small set of hit points on a selected part’s
     surface via mouse clicks in the Three.js viewport.
   - Fit a sphere to the collected points to determine the connector center and
     radius.
3. Render ball connector gizmos in the viewport:
   - Represent each ball connector with a small sphere or marker at the fitted
     center, styled distinctly from regular part geometry.
   - Ensure that connector gizmos update or move correctly when their
     associated part’s transform changes.
4. Surface connectors in the sidebar UI:
   - Add a simple connectors list (e.g., grouped under each part or in a
     dedicated section) showing connector labels and types.
   - Allow selecting a connector from the list to highlight it in the
     viewport.
   - Allow deleting a connector from the list.
5. Keep the code and data model structured so that future efforts can:
   - Add additional connector types (socket, peg, hole).
   - Introduce a joint model that references compatible connectors.
   - Persist connectors as part of the project format.

## Risks / Open Questions

- Sphere fitting quality may be sensitive to the number and distribution of
  user-selected points; we may need to iterate on UX (e.g., minimum number of
  samples, clear instructions).
- Hit testing against part geometry must be implemented carefully to avoid
  performance issues on large meshes.
- Connector gizmos must remain visually clear even when parts are dense or
  overlapping; we may need small UI tweaks for contrast and size.
- The exact structure of connector state (e.g., where it lives relative to
  parts) may need adjustment once joints and persistence are implemented.

## Status

- Status: Approved by user on 2025-11-29.
