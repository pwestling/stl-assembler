# Testing Plan – Ball Connector Pivot Rotation

## Testing Strategy

- Add or update unit-level tests (where feasible) around the transform application logic that:
  - Verify that, for a part with a ball connector, changing rotation keeps the ball connector’s world-space center fixed while updating the part’s position.
  - Verify that parts without ball connectors retain the existing behavior (rotation around the part origin).
- Perform manual integration testing in the web app:
  - Author a ball connector on a part, snap it into a socket using the Joints panel, then adjust the part’s rotation and confirm that the ball remains seated while the rest of the part moves.
  - Rotate a part that has a ball connector but is not in a joint, and confirm that rotation behaves as expected around the ball center.
  - When a part has multiple ball connectors, selecting a specific ball connector should cause rotation to pivot around that connector; when no connector is selected, rotation should pivot around the part’s first ball connector.

## Tooling

- Use the existing web app under `apps/web` for manual testing.
- Use the existing test harness/tooling for geometry or transform helpers if applicable; otherwise, consider introducing a small focused test for the pivot math (e.g., Bun or Node-based test, consistent with existing patterns).

## Automation

- Run the existing test suite for the project (e.g., via `uv run` or the repo’s recommended commands) after implementing changes to ensure no regressions.

Status: Draft – will be refined once the final design is approved.
