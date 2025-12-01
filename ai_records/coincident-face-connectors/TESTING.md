# Testing Plan – Coincident Face Connectors

## Testing Strategy

- **Geometry and math helpers**
  - Add a Bun-based harness under `apps/web/tools/` to exercise plane fitting and face basis construction for planar regions.
    - Generate synthetic coplanar points on simple planes (e.g., `z = 0`, `x = 1`) and verify the fitted plane normal, representative point, and orthogonal basis vectors.
  - Add a second harness for face–face joint solving that:
    - Creates two synthetic parts, each with a single face connector defined on parallel planes.
    - Applies a face–face joint with zero offset/slide/twist and verifies that the faces become coincident with opposite normals.
    - Applies non-zero offset/slide/twist values and checks that the resulting transforms respect the expected degrees of freedom.

- **Persistence round-trip**
  - Extend or mirror the existing project persistence harness to cover:
    - A part containing both ball/socket and face connectors.
    - A project containing both ball–socket and face–face joints.
  - Verify that saving and loading preserves:
    - Connector arrays and joint discriminant types.
    - Face plane parameters, boundary samples, and slide/twist parameters.

- **App-level manual behavior**
  - Run the `apps/web` dev server and manually verify:
    - The new “Add face connector” control appears in the header.
    - Clicking a planar region on the selected part creates a face connector and highlights the detected region in the viewport.
    - Face connectors appear in the Connectors list for the part with sensible labels.
    - Creating a face–face joint between two parts aligns the chosen faces so they visually touch, with interactive control over offset/slide/twist.

## Tooling

- Use existing `apps/web` tooling:
  - Bun + TypeScript for small math/joint harness scripts in `apps/web/tools/`.
  - Vite dev server for manual UI verification (`cd apps/web && bun run dev`).

## Automation

- Add harness scripts (names subject to refinement during implementation), for example:
  - `apps/web/tools/run-face-plane-tests.ts` – plane fitting and basis construction tests.
  - `apps/web/tools/run-face-joint-tests.ts` – face–face joint solver tests.
  - `apps/web/tools/run-face-persistence-tests.ts` – project persistence round-trip that includes face connectors and joints.
- Execute harnesses via:

```sh
cd apps/web
bun run tools/run-face-plane-tests.ts
bun run tools/run-face-joint-tests.ts
bun run tools/run-face-persistence-tests.ts
```

## If No Additional Automated Tests Are Added

- If any of the above harnesses prove redundant or too costly relative to their value (for example, if some behavior is tightly coupled to Three.js rendering and pointer events), we will:
  - Document the rationale here.
  - Rely on the existing harnesses plus manual QA in the running web app.

