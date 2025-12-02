# Add Joint Selection UI

## Problem Statement

The current UI for working with joints and connectors does not expose joints in a connector-centric way, makes joint snapping fire on dropdown changes, and always rotates parts around their origins instead of around the selected connector. This makes it hard to select and adjust a specific joint, reason about its offset, and perform precise rotations relative to the active connector.

## Constraints & Assumptions

- The existing domain model for connectors and joints (including ball/socket and face connectors) should remain the source of truth; this effort focuses on UI, selection state, and how transforms are applied.
- The app is a browser-based React+Three.js frontend with business logic already extracted into service modules under `src/services/`.
- Project persistence (IndexedDB) is already wired to save/load joints, connectors, selection, and per-part transforms; any new selection state or joint fields must fit into the existing persistence/versioning scheme.
- We assume that each joint is associated with exactly two connectors, and that connectors are already grouped per part in existing state.
- Rotations should be implemented by keeping the chosen connector's world position fixed and updating the part transform accordingly, consistent with prior ball-connector pivot work.

## Proposed Approach

1. Extend the joints/connectors UI so that when a part is selected, each connector for that part lists all joints attached to it directly underneath the connector entry.
2. Add joint selection state to the app: selecting a joint in the UI marks it as the active joint, highlights it in the viewport, and surfaces its offset controls in a focused inspector.
3. Refine the "snap joint" controls so that snapping is performed only when an explicit button is pressed, not when joint-related dropdowns (e.g., target connector selection) change.
4. Update rotation behavior so that when a connector is selected on a part, rotations treat that connector as the origin; for face connectors, compute a local basis with the plane normal as the Z axis and rotate around that axis through the connector center.
5. Ensure that the new joint selection and rotation behavior integrates cleanly with existing selection state, persistence, and keyboard/mouse interaction patterns.

## Risks / Open Questions

- UI layout: where exactly to place per-connector joint listings and active-joint offset controls so the panel remains usable for parts with many connectors and joints.
- Interaction conflicts between part selection, connector selection, and joint selection (e.g., what happens when a joint references connectors on two different parts and both are visible in the UI).
- For face connectors, we must confirm whether the existing face connector representation already exposes a stable plane normal and center suitable for use as a rotation basis; if not, we may need to extend the model or add helpers.
- Performance implications of updating transform pivots dynamically based on connector selection, especially when dragging rotation controls.

Status: Approved by user on 2025-12-02; implementation completed on 2025-12-02.
