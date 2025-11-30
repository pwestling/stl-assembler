# Connector Point Selection Feedback

## Problem Statement

When authoring ball or socket connectors, the current UI only toggles a generic
“Click points for ball/socket…” header button state. Users do not get feedback
on how many sample points are required, how many have already been selected, or
where those points are on the part surface. This makes it hard to understand
progress toward creating a connector and to correct mis-clicks early.

## Constraints & Assumptions

- Connector authoring continues to be driven by clicking sample points in the
  Three.js viewport on the currently selected part.
- The existing sampling logic requires a fixed minimum number of points
  (currently four) to fit a ball or socket.
- We should not significantly change the connector data model or the way
  connectors are persisted on parts.
- Visual and textual feedback should remain lightweight so it does not clutter
  the viewport or sidebar.

## Proposed Approach

- Extend the viewport’s connector sampling flow to:
  - Track the current sampling mode (`ball` or `socket`), selected part, and
    the number of sample points collected so far.
  - Render small preview markers at each sampled point on the part surface so
    users can see exactly where they have clicked.
  - Expose a simple overlay in the viewport showing:
    - Whether the user is adding a ball or socket connector.
    - How many points have been selected versus the minimum required.
    - A short hint (“Click on the part to add points”) while sampling is
      active.
- Reset sampling state and preview markers whenever:
  - A connector has been successfully created.
  - The user switches between ball and socket modes.
  - The user deselects the part or leaves connector authoring mode.

## Risks / Open Questions

- Exact visual styling for the sample point markers and overlay text may need
  iteration to feel balanced against the rest of the UI.
- If future versions change the required number of sample points, we should
  ensure the overlay uses a shared constant so it stays in sync with the
  sampling logic.

Status: Approved by user on 2025-11-30.
