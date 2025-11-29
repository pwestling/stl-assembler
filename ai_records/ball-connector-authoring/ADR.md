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

