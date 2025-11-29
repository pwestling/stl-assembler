# ADR – Ball Connector Authoring

## Decision 1 – Where to Store Connector State

- **Context**
  - Ball connectors need to be associated with parts, rendered in the
    Three.js viewport, and edited via the React UI. The chosen location for
    connector state should make it easy to extend with additional connector
    types and joints later.
- **Options Considered**
  - Store connectors directly on each `Part` object (e.g., `part.connectors`).
  - Maintain a separate `connectors` collection in app-level state keyed by
    `partId`.
- **Initial Direction (Draft)**
  - Start by associating connectors directly with `Part` objects so that part
    and connector data move together, while keeping the design flexible enough
    to extract a separate collection later if needed.
- **Consequences**
  - Viewport and sidebar code can access connectors via the same structures
    they already use for parts.
  - Future refactors may be needed if we decide that connectors should be
    stored or persisted independently of parts.

## Decision 2 – Sphere Fitting Approach

- **Context**
  - Ball connectors require a center and radius fitted from a handful of user
    clicks on the mesh surface. The fitter must be lightweight, deterministic,
    and run entirely in the browser without external dependencies.
- **Options Considered**
  - Implement an exact sphere through four points and reject over-constrained
    sets.
  - Implement a small least-squares solver over an algebraic sphere model
    using a custom 4×4 linear system solver.
- **Decision**
  - Use a least-squares algebraic fit: construct a normal equation system
    (AᵀA x = Aᵀb) from the sampled points and solve it with a simple Gaussian
    elimination routine specialized for 4×4 matrices.
- **Consequences**
  - The implementation stays small and dependency-free, suitable for the
    current bundle.
  - The fitter is robust to more than four samples and minor numeric noise, and
    can be revisited later if we need stronger numeric guarantees.
