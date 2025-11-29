# Testing Plan – Socket Connector Authoring

## Testing Strategy

- Extend existing Bun-based geometry tests (if any) to cover the new socket
  fitting helper:
  - Given synthetic rim points sampled from a known sphere and plane, verify
    that the fitted center, radius, and axis are close to the expected values.
- Add viewport/app-level tests where practical:
  - Prefer small, focused helpers that can be tested without a DOM when
    possible (for example, pure math functions, data transformations).
- Perform manual exploratory testing in the web app:
  - Import simple STL models with clearly visible ball/socket joints.
  - Author several ball and socket connectors and confirm:
    - Gizmos appear at reasonable positions and scales.
    - Socket gizmos move correctly when part transforms change.
    - Selection and deletion from the sidebar work as expected.

## Tooling

- Use the existing Bun tooling for TypeScript tests and small harnesses.
- For any new pure helpers, prefer colocated test harnesses under `tools/` or a
  small test entry that can be run via `bun test` or an equivalent script.

## Automation

- Run the relevant Bun test commands locally as part of this effort.
- Ensure that any new test entry points are wired into `package.json` scripts
  if that aligns with existing patterns.

## If No Automated Tests Are Added

- If we determine that adding automated tests for the socket fitter or related
  helpers would be disproportionately complex relative to their value, we will:
  - Document the rationale here.
  - Rely on manual QA using representative STL models.

