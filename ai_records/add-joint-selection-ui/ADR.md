# ADR – Add Joint Selection UI

## Context

Users need finer control and clearer feedback when working with joints. The current UI does not clearly expose which joints are connected to which connectors, snapping can occur implicitly when dropdowns change, and part rotation always uses the part origin as the pivot instead of the selected connector. Face connectors additionally require rotations to align with their plane normals.

## Decision 1 – Connector-Centric Joint Listing and Active Joint

We will introduce a connector-centric view of joints, listing all joints associated with each connector under that connector in the UI, and add an explicit "active joint" selection state that drives the joint inspector and viewport highlighting.

### Options Considered

1. Keep a flat list of joints and rely on naming/IDs to locate the desired joint.
2. Group joints by connector in the UI and introduce an active-joint concept tied to selection.

### Decision

We choose option 2 to make it obvious which joints attach to a given connector and to streamline joint selection and editing.

### Consequences

- Slightly more complex UI rendering and selection state.
- A clearer mental model for users, especially on parts with many connectors and joints.

## Decision 2 – Explicit Snap Actions Only

We will change "snap joint" behavior so that snapping only occurs when the user explicitly clicks a snap button, never as a side effect of changing dropdowns or other selectors.

### Options Considered

1. Keep current behavior where changing target connector or joint selection may re-snap automatically.
2. Restrict snapping to explicit button clicks.

### Decision

We choose option 2 to avoid surprising users with automatic geometry changes during configuration.

### Consequences

- Users gain predictable, undoable snap operations.
- Slightly more clicks in some workflows, but improved control.

## Decision 3 – Connector-Based Rotation Pivot (Including Face Connectors)

We will update rotation behavior so that when a connector is selected on a part, the part rotates around that connector's position. For face connectors, we use the fitted plane's centroid as the pivot point (the line perpendicular to the plane through this point is the conceptual rotation axis), while preserving the existing Euler-based rotation controls and ball-connector pivot logic.

### Options Considered

1. Always rotate around the part origin, regardless of connector selection.
2. Rotate around the selected connector, with specialized handling for face connectors.

### Decision

We choose option 2 to align rotations with the user's current focus and to make precise joint adjustments easier.

### Consequences

- Requires careful transform math and updates to any existing pivot logic.
- Improves predictability when rotating parts to inspect or adjust a specific connector.

This ADR will be updated if additional architectural decisions arise during implementation.
