# ADR – Socket Connector Authoring

## Decision 1 – Socket Representation

- **Context**
  - Sockets extend the connector model beyond balls and require additional
    orientation data (axis) to be useful for future joint snapping.
- **Options Considered**
  - Represent sockets using the same sphere-only payload as balls (center and
    radius only).
  - Add an explicit `axis` vector to sockets, derived from rim geometry.
- **Proposed Direction (Draft)**
  - Represent sockets as spheres with an associated axis vector, so that
    future ball-socket joints can align both center and orientation.

## Decision 2 – Axis Fitting Heuristic

- **Context**
  - The spec suggests using vertex normals or a fitted plane around the socket
    rim to define an opening axis.
- **Options Considered**
  - Average hit surface normals to estimate the axis direction.
  - Fit a plane to rim sample points and use the plane normal as the axis.
- **Proposed Direction (Draft)**
  - Start with a simple plane fit over the sampled 3D points and use its
    normal as the axis, falling back to a reasonable default if the fit is
    degenerate.

## Decision 3 – Visualization

- **Context**
  - The viewport already renders ball connectors as small yellow spheres.
  - Sockets need a distinct visual treatment without overwhelming the scene.
- **Options Considered**
  - Use a different color and/or transparency for socket spheres.
  - Add a small line or arrow to indicate axis direction.
- **Proposed Direction (Draft)**
  - Render sockets as spheres in a distinct color from balls and, if it proves
    helpful, a short axis line. We will bias toward a simple implementation
    first and iterate on visuals based on usability.

