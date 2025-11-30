# ADR – Ball Connector Pivot Rotation

This file captures architectural decisions made while implementing ball-connector-based rotation pivots.

## Decision 1 – Pivot Choice for Ball Connectors (2025-11-30)

**Context**

Parts can have zero or more ball connectors. When rotating a part, the default behavior is to rotate around the part origin, which makes it awkward to pose parts that are meant to rotate around a ball joint.

**Options Considered**

1. Always rotate around the part origin, regardless of connectors.
2. Rotate around a single, fixed ball connector per part (e.g., “primary” ball).
3. Rotate around the currently selected ball connector if available, otherwise fall back to a default ball on that part.
4. Tie the pivot strictly to the ball used by the active joint, if any.

**Decision**

- Use option 3:
  - If the part has a ball connector whose id matches the current `selectedConnectorId`, use that ball as the rotation pivot.
  - Otherwise, use the first ball connector defined on that part.
  - If the part has no ball connectors, continue to rotate around the part origin.
- Pivot behavior is independent of joint state: once a part has a ball connector, all rotations use a ball pivot (per the rule above), whether or not the part is currently snapped into a socket.

**Consequences**

- Users get intuitive pivot behavior for parts with ball connectors, especially when posing jointed parts.
- The behavior is predictable: selecting a specific ball connector makes it the pivot, but users do not need to manage an explicit “primary pivot” flag.
- Implementation remains localized to transform update logic in the app, without changing the joint model or connector storage.

