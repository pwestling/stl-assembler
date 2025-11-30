# Testing – Local Storage Persistence

## Testing Strategy

- Add unit-level or harness-style tests around the new persistence module to verify:
  - Correct serialization and deserialization of the project snapshot (parts metadata, transforms, connectors, joints, and selection state) without involving React.
  - Correct round-tripping of STL binaries through the persistence layer by reusing the existing STL parser.
- Perform manual end-to-end verification in the web app:
  - Import one or more STLs, adjust transforms, define connectors, and create a joint.
  - Reload the page and confirm that parts, transforms, connectors, joints, and selection state are restored.

## Tooling

- Reuse the existing Bun + TypeScript harness style used for geometry and joint math to exercise persistence code where practical.
- Run `bun test` or the closest existing Bun-based script for harnesses as documented in the repo and prior efforts.

## Automation

- In this effort, automated tests will focus on the persistence module and any small harness scripts we add.
- Full browser-level E2E automation (e.g., Playwright) is out of scope for this iteration and can be considered in a later effort.

