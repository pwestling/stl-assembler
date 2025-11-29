# Effort: Socket Connector Authoring

## Problem Statement

Ball connectors can be authored and visualized, but users cannot yet define
matching socket connectors on parts. Without sockets, we cannot create
ball-socket joints, so the core "connector-driven assembly" workflow remains
incomplete. This effort adds authoring and visualization for **socket
connectors** so that future work can introduce snapping between balls and
sockets.

## Constraints & Assumptions

- Scope is limited to **socket connectors**:
  - No joint model or snapping behavior yet.
  - Peg/hole connectors remain out of scope for this effort.
- Connector state continues to live with `Part` objects in app-level state,
  following the ball connector authoring decisions.
- Connectors are still in-memory only; persistence to a project format will be
  handled by a later effort.
- UX should mirror the project spec where reasonable:
  - User selects a part, enters "Add Socket Connector" mode, and clicks a
    handful of points around the socket opening.
- Implementation should reuse the existing Three.js + React patterns for
  raycasting, sample collection, and gizmo rendering.

## Proposed Approach

1. **Extend connector domain model**
   - Update `ConnectorType` to support both `"ball"` and `"socket"`.
   - Introduce a socket payload that includes at least:
     - `center` (Vec3-like),
     - `radius` (number),
     - `axis` (normalized direction vector for socket opening).
   - Keep sockets stored alongside balls on `Part.connectors` and ensure the
     type information is explicit enough for future joints.

2. **Add socket authoring mode to the viewport**
   - Add app UI state and controls to toggle "Add Socket Connector" mode.
   - In this mode, collect raycast samples on the selected part when the user
     clicks in the viewport.
   - Implement a small helper to:
     - Fit a sphere to the sampled points.
     - Estimate an opening axis using a simple heuristic (for example, fit a
       plane to the rim points and use its normal as the axis).
   - Once enough samples are collected and a fit succeeds, create a socket
     connector entry for the selected part.

3. **Render socket gizmos in the viewport**
   - Render socket connectors as small gizmos:
     - A sphere (for center/radius) distinctively colored from balls.
     - Optionally a short line or arrow for the axis direction.
   - Ensure socket gizmos transform correctly with their parts and participate
     in the existing selection highlighting logic.

4. **Expose sockets in the sidebar UI**
   - Update the connectors section in the `PartsPanel` to:
     - Display connector type (ball vs socket) and label.
     - Allow selection and removal of sockets as with balls.
   - Ensure that selecting a socket in the sidebar highlights the
     corresponding gizmo in the viewport.

5. **Prepare for future joints**
   - Keep the design compatible with a later `Joint` model that will connect
     ball and socket connectors.
   - Avoid assumptions that would make joints or snapping difficult (for
     example, store axis in a consistent coordinate space and with a clear
     direction convention).

## Risks / Open Questions

- The axis-fitting heuristic for sockets may be noisy on messy geometry; we
  may need to refine sampling or provide basic visual feedback so users can
  judge connector quality.
- The visual representation for sockets must be distinctive but not cluttered;
  we may need to iterate on colors, sizes, or whether to show the axis arrow
  in this first version.
- It is not yet decided whether connectors should eventually move to a
  top-level collection for persistence; this effort keeps them on parts, but
  later refactors might adjust this.

## Status

- Status: Approved by user on 2025-11-29.
