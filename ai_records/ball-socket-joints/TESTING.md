# Testing Plan – Ball–Socket Joints & Snapping (v1)

## Testing Strategy

- **Geometry-level sanity checks**
  - Add or extend a small Bun-based harness (similar to the existing
    sphere/plane fit scripts) to exercise the joint snapping helper:
    - Construct synthetic parts with simple transforms and known connector
      positions/axes.
    - Apply a joint with a given offset and verify that the computed ball part
      position places the ball connector at `socketCenter + socketAxis * offset`
      within a small tolerance.
- **App-level behavior (manual)**
  - Import two simple STLs that visually approximate a ball and socket.
  - Author one ball connector on the “ball” part and one socket connector on
    the “socket” part.
  - Use the Joints panel to:
    - Create a joint between the ball and socket.
    - Confirm that the ball part snaps so the ball appears seated at the
      socket location.
    - Adjust the offset value and confirm the ball moves along the socket axis.
    - Remove the joint and confirm that no further automatic snapping occurs.

## Tooling

- Reuse existing `apps/web` tooling:
  - Use Bun scripts under `apps/web/tools/` for small, focused math/joint
    helper harnesses.
  - Continue using the Vite dev server for manual QA.

## Automation

- Introduce a lightweight script under `apps/web/tools/` (e.g.,
  `run-joint-snap-tests.ts`) that:
  - Sets up synthetic parts/connectors in memory.
  - Invokes the joint snapping helper for various offsets.
  - Throws on significant deviation from expected positions.
- Wire this script so it can be executed via:

```sh
cd apps/web
bun run tools/run-joint-snap-tests.ts
```

## If No Additional Automated Tests Are Added

- If adding the dedicated harness proves unnecessary because the joint
  helper remains very small and can be inspected easily, we will:
  - Document the rationale here.
  - Rely on manual QA as described above.

