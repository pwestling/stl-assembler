# Effort: Ball–Socket Joints & Snapping (v1)

## Problem Statement

The web app supports importing parts, per-part transforms, and authoring both
ball and socket connectors. However, there is still no way to **create joints**
between connectors or automatically **snap** parts together. Users must
continue manually positioning parts, which blocks the core connector-driven
assembly workflow described in the project spec (Milestone 4 – Joints &
Snapping).

This effort introduces a first, minimal implementation of ball–socket joints so
that users can:

- Create a joint between a ball connector and a socket connector.
- Snap the movable part so that the ball sits at the socket opening.
- Adjust the insertion offset along the socket axis via a simple inspector.

Peg/hole joints, joint persistence, and full twist handling will be left for
future efforts.

## Constraints & Assumptions

- Scope is limited to **ball ↔ socket** joints:
  - Peg/hole joints are out of scope.
  - Only one movable part per joint (the part containing the ball).
- Joints live in in-memory app state only; persistence into a project format
  will be handled later.
- We will bias toward a **single-joint-at-a-time** interaction model in the UI
  (at least initially) even though the data model allows multiple joints.
- Joint transforms will be applied by recomputing the ball part’s position from
  the current part transforms and connector definitions whenever joint data
  changes.
- Twist (rotation around the joint axis) will be represented on the `Joint`
  model but not yet applied to part orientation; implementing twist correctly
  is deferred to a future effort.
- We will not introduce a global state library; joints will be managed in the
  existing `App` component state.

## Proposed Approach

1. **Joint domain model**
   - Define a `Joint` interface for ball–socket joints (id, ballConnectorId,
     socketConnectorId, offset, twistDeg) in `apps/web/src/parts.ts` or an
     adjacent module.
   - Extend the app-level state in `App.tsx` to hold a collection of joints
     (initially expected to be small).

2. **Joint creation flow**
   - Add a simple **Joints panel** in the sidebar that:
     - Lists available ball and socket connectors (by part + label).
     - Lets the user pick one ball connector and one socket connector.
     - Provides a “Create ball–socket joint” button that:
       - Validates connector types.
       - Creates a new `Joint` object.
   - On joint creation, compute and apply an initial snap transform so that the
     ball center aligns with the socket center (offset = 0).

3. **Joint transform application**
   - Implement a small helper that, given a joint and the current parts,:
     - Computes world-space positions and axis using the parts’ transforms and
       connector definitions.
     - Computes a new position for the ball’s part so that:
       - The ball center lies on the socket axis at `center + axis * offset`.
       - The part’s rotation is left unchanged (twist is ignored for now).
   - Wire this helper so that whenever joints change (creation or offset
     updates), the affected ball part’s position is recomputed.

4. **Joint inspector UI**
   - Extend the Joints panel to:
     - List existing joints with a readable label
       (e.g., `Joint 1 – PartA:Ball1 ↔ PartB:Socket1`).
     - Show and edit the joint’s `offset` via a numeric input (mm).
     - Provide a “Remove” action to delete a joint.
   - When the offset changes, recompute and apply the joint transform for the
     associated ball part.

5. **Visual feedback & selection**
   - Reuse the existing `selectedConnectorId` state so that selecting a ball or
     socket from the Joints panel highlights the corresponding connector gizmo
     in the viewport.
   - Ensure that snapping a joint updates the viewport immediately so users can
     see the effect.

## Risks / Open Questions

- Applying joint transforms on top of manual per-part transforms may create
  confusing interactions:
  - This effort will treat joints as “instant snap” operations that update the
    current part transform; manual edits afterward can move parts away from the
    joint without updating joint parameters.
  - A future effort may introduce a more explicit separation between “base”
    transforms and “joint-driven” transforms.
- Limiting the UI to effectively one active joint may feel restrictive:
  - The `Joint` data model will allow multiple joints, but the helper logic
    will initially apply only the first active joint to avoid complex
    transform composition.
  - Multi-joint support can be added later once we understand typical usage.
- Twist handling is intentionally deferred:
  - The model includes `twistDeg`, but the initial solver will not modify
    orientation based on twist.
  - A follow-up effort can implement twist-aware orientation changes once we
    are confident in the basic snapping behavior.

## Status

- Status: Auto-approved by agent on 2025-11-30 per user instruction to proceed
  without pause.

