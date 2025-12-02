# ADR – Multi-joint lifecycle UI

## Context

Users want to create and manage multiple joints between connectors, keep those joint objects stable over time, and be able to select any existing joint to edit its offsets/slide/twist and re-snap it. The previous implementation implicitly reused the first ball–socket / face–face joint in state when changing dropdowns or snapping, which made older joint relationships disappear and confused the connector-based joint listing.

## Decision 1 – Treat each create action as a new joint

Instead of reusing the first joint of a given type, each explicit create action in the Joints panel will instantiate a new `Joint` with a stable `id` and default parameters, append it to the `joints` array, and mark it as the active joint.

### Consequences

- Users can accumulate multiple joints over time and revisit any of them via the connector-scoped list.
- Joint removal only affects the selected joint, leaving other relationships intact.

## Decision 2 – Separate joint creation from snapping

The Joints panel will provide connector dropdowns and a "Create joint" button per type (ball–socket and face–face). Snapping will be driven by a separate "Snap active joint" control that applies the currently active joint using `applyJointToParts`.

### Consequences

- Creation no longer implicitly snaps, and snapping never creates or rewires joints.
- Dropdown changes no longer mutate joint objects; they only configure which connectors will be used for the next creation.

## Decision 3 – Single active joint for editing

We keep a single `activeJointId` that identifies the joint whose parameters and snapping behavior are currently being edited. Selecting a joint from the connector list sets `activeJointId`, and the Joints panel shows controls only for the active joint of the relevant type.

### Consequences

- The mental model becomes "select a joint, then edit and snap it".
- The Joints panel no longer tries to infer an "active" joint by falling back to the first joint of a type when none is selected.

Status: Initial ADR for this effort; refine if the UI needs further iteration.
