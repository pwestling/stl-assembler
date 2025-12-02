# Multi-joint lifecycle UI

## Problem Statement

The current joint selection UI still effectively supports only one ball–socket and one face–face joint at a time. `handleCreateJoint` / `handleCreateFaceJoint` reuse and overwrite the first joint of each type, which makes the connector-scoped joint list appear to "move" joints around and prevents users from returning to older joints. Joint creation is not clearly separated from snapping, and the Joints panel does not yet expose a dedicated, explicit joint-creation flow.

## Constraints & Assumptions

- The existing `Joint` model (with stable `id`, connector references, and offset/twist/slide parameters) remains the single source of truth for joints.
- Joints should be persistent project state, saved via the existing IndexedDB snapshot mechanism, and remain editable until explicitly removed.
- Snapping should only occur on explicit snap button clicks, not implicitly when dropdowns or joint parameters change.
- The connector-scoped listing added in the previous effort should continue to show all joints involving a connector and be the primary way to select an existing joint.

## Proposed Approach

1. Change joint creation logic in `App.tsx` so that each create action adds a new `Joint` with a stable `id` instead of reusing the first joint of that type; deletion will remove only the targeted joint.
2. Refactor `JointsPanel` so dropdowns are purely for selecting connector pairs for a **new** joint, with a clear "Create joint" button per joint type that is the only place new joint objects are created.
3. Keep a single `activeJointId` used to drive editing controls and snapping; selecting a joint from the connector list sets `activeJointId`, and editing controls always refer to that joint.
4. Provide a single "Snap active joint" button that applies the currently active joint via `applyJointToParts`, leaving creation and snapping clearly separated.
5. Ensure persistence and existing harness tests still pass, and extend tests if needed to cover the new multi-joint semantics where it affects math or persistence.

## Risks / Open Questions

- UI complexity: juggling creation controls and active-joint editing within the same panel may be confusing if not clearly labeled.
- Large projects with many joints may eventually need a dedicated joints list UI; for now we will rely on the connector-scoped list plus the existing editing panel.
- Connectors deleted from a part currently leave dangling joints; we will keep existing behavior (no automatic joint deletion) to avoid expanding scope.

Status: Initial plan drafted 2025-12-02 for follow-up work on joint lifecycle and creation.
