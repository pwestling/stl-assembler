# ADR – Connector Point Selection Feedback

## Decision 1 – Where to Surface Sampling Feedback

### Context

Users need clearer guidance when selecting points for ball and socket
connectors: how many points are needed, how many have been selected, and where
those clicks landed on the part. The current sampling implementation and point
picking logic live inside the Three.js viewport component (`Viewport3D`).

### Options Considered

1. **Lift sampling state into the top-level React app**
   - Pros:
     - Makes the sampling progress available to header buttons and sidebar.
     - Could enable more complex workflows (e.g., undoing single sample points)
       later.
   - Cons:
     - Requires threading low-level sampling details (Three.js points) through
       application state that otherwise stays domain-focused.
     - Increases coupling between the viewport and the rest of the app.

2. **Keep sampling state inside the viewport and add a local overlay + markers**
   - Pros:
     - Keeps sampling logic and visual feedback co-located with the raycasting
       and mesh manipulation code.
     - Requires minimal changes to the rest of the app (no new props or
       cross-component state).
     - Easy to reset when sampling completes or modes change.
   - Cons:
     - Sampling progress is only visible in the viewport, not in the header.

### Decision

Choose **Option 2**: keep sampling state inside the `Viewport3D` component and
add a lightweight overlay plus sample point markers in the viewport.

This keeps the implementation small, localized, and easy to reason about,
while still giving users the feedback they need during connector authoring.

### Consequences

- The main app (`App.tsx`) does not need to change its state model for this
  effort.
- Future enhancements that need global awareness of sampling state can still
  be implemented later by lifting a minimal version of this state if needed.
- Manual testing remains the primary validation mechanism for the new visual
  feedback.

