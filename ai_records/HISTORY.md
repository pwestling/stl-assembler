## setup-build-tooling-and-scaffold

- **Description**: Initialize repo-level tooling and minimal directory scaffold.
- **Date**: 2025-11-29
- **Summary**:
  - Added `.mise.toml` pinning Bun and Python versions.
  - Introduced a root `README.md` describing tooling and layout.
  - Created `apps/`, `packages/`, and `tools/` directories with purpose-focused READMEs.
  - Added a minimal Bun starter entrypoint at `src/index.ts` and wired basic scripts in `package.json`.
- **Files**:
  - PLAN: `ai_records/setup-build-tooling-and-scaffold/PLAN.md`
  - ADR: `ai_records/setup-build-tooling-and-scaffold/ADR.md`
  - TESTING: `ai_records/setup-build-tooling-and-scaffold/TESTING.md`
  - COMMITS: `ai_records/setup-build-tooling-and-scaffold/COMMITS.md`

## scaffold-web-viewport

- **Description**: Scaffold the first React + TypeScript web app with a Three.js viewport.
- **Date**: 2025-11-29
- **Summary**:
  - Added effort planning records under `ai_records/scaffold-web-viewport/`.
  - Created `apps/web` React + TypeScript + Vite-style application shell with basic layout.
  - Implemented a Three.js-powered `Viewport3D` component with orbit controls, grid, axes, and a lit cube.
  - Wired root-level Bun scripts (`web:dev`, `web:build`, `web:preview`) and updated the root `README.md` with web app instructions.
- **Files**:
  - PLAN: `ai_records/scaffold-web-viewport/PLAN.md`
  - ADR: `ai_records/scaffold-web-viewport/ADR.md`
  - TESTING: `ai_records/scaffold-web-viewport/TESTING.md`
  - COMMITS: `ai_records/scaffold-web-viewport/COMMITS.md`

## stl-import-and-part-list

- **Description**: Add STL import support to the web app and surface imported meshes as parts in the UI.
- **Date**: 2025-11-29
- **Summary**:
  - Introduced a minimal `Part` model and app-level state for managing parts and selection.
  - Implemented an STL loader utility that supports both binary and ASCII STL parsing, plus a small Bun-based test harness.
  - Wired an "Import STL files…" control in the header to load one or more STL files and render them as meshes in the Three.js viewport.
  - Added a dedicated Parts panel in the sidebar that lists imported parts, shows triangle counts, and lets the user select a part, with matching highlight feedback in the viewport.
- **Files**:
  - PLAN: `ai_records/stl-import-and-part-list/PLAN.md`
  - ADR: `ai_records/stl-import-and-part-list/ADR.md`
  - TESTING: `ai_records/stl-import-and-part-list/TESTING.md`
  - COMMITS: `ai_records/stl-import-and-part-list/COMMITS.md`

## add-local-dev-bin-script

- **Description**: Add a bin script to simplify starting the main web app during local development.
- **Date**: 2025-11-29
- **Summary**:
  - Introduced `bin/local-dev.sh`, which resolves the repo root, checks for `bun` on the PATH, and runs `bun run web:dev`.
  - Updated the root `README.md` with a "Convenience: bin/local-dev.sh" section documenting how and when to use the script.
- **Files**:
  - PLAN: `ai_records/add-local-dev-bin-script/PLAN.md`
  - ADR: `ai_records/add-local-dev-bin-script/ADR.md`
  - TESTING: `ai_records/add-local-dev-bin-script/TESTING.md`
  - COMMITS: `ai_records/add-local-dev-bin-script/COMMITS.md`

## per-part-transforms-and-focus

- **Description**: Add per-part transform support and a frame-selected control to make inspecting and positioning parts possible.
- **Date**: 2025-11-29
- **Summary**:
  - Extended the `Part` model with serializable position and rotation fields.
  - Updated the Three.js viewport to apply each part's transform when creating meshes.
  - Added sidebar controls to edit the selected part's position and rotation in degrees.
  - Introduced a "Frame selected part" button that recenters the camera on the selected part using its bounding box.
- **Files**:
  - PLAN: `ai_records/per-part-transforms-and-focus/PLAN.md`
  - ADR: `ai_records/per-part-transforms-and-focus/ADR.md`
  - TESTING: `ai_records/per-part-transforms-and-focus/TESTING.md`
  - COMMITS: `ai_records/per-part-transforms-and-focus/COMMITS.md`

## ball-connector-authoring

- **Description**: Introduce ball connector authoring so users can define joints by clicking on geometry, visualize them in the viewport, and manage them from the sidebar.
- **Date**: 2025-11-29
- **Summary**:
  - Added connector domain models (`ConnectorType`, `Connector`, and `ConnectorSphere`) and extended the `Part` model with optional connectors.
  - Implemented a ball connector authoring mode in the Three.js viewport that raycasts clicks on the selected part, fits a sphere to sampled points, and creates connectors with gizmos that follow part transforms.
  - Added a connectors section to the sidebar for the selected part, allowing users to see, select, and remove ball connectors, with selection reflected visually in the viewport.
  - Introduced a small Bun-based harness to test the sphere-fitting utility with synthetic data.
- **Files**:
  - PLAN: `ai_records/ball-connector-authoring/PLAN.md`
  - ADR: `ai_records/ball-connector-authoring/ADR.md`
  - TESTING: `ai_records/ball-connector-authoring/TESTING.md`
  - COMMITS: `ai_records/ball-connector-authoring/COMMITS.md`

## socket-connector-authoring

- **Description**: Add socket connector authoring so users can define matching sockets on parts, visualize them in the viewport, and prepare for ball–socket joint snapping.
- **Date**: 2025-11-29
- **Summary**:
  - Defined a plane-fitting helper in the geometry module and a Bun-based harness to validate socket rim normals.
  - Extended the connector domain model to include `socket` connectors with center, radius, and axis data stored per part.
  - Updated the web app header controls and viewport to support a dedicated "Add socket connector" mode that reuses the existing raycast sampling flow.
  - Rendered socket gizmos in the Three.js viewport with a distinct color and kept them integrated with the existing connector selection and deletion flows in the sidebar.
- **Files**:
  - PLAN: `ai_records/socket-connector-authoring/PLAN.md`
  - ADR: `ai_records/socket-connector-authoring/ADR.md`
  - TESTING: `ai_records/socket-connector-authoring/TESTING.md`
  - COMMITS: `ai_records/socket-connector-authoring/COMMITS.md`

## ball-socket-joints

- **Description**: Introduce a first-pass ball–socket joint model, snapping behavior, and a simple joints panel in the web app.
- **Date**: 2025-11-30
- **Summary**:
  - Defined a `Joint` domain model for ball–socket joints and wired joint state into the main React app.
  - Implemented a joint snapping helper that computes the ball part's position from connector geometry and part transforms, aligning the ball center to the socket axis with a configurable offset.
  - Added a `JointsPanel` sidebar component that lets users pick ball/socket connectors, snap the ball to the socket, adjust offset, and remove the active joint.
  - Introduced a small Bun-based joint snap harness script to verify that the computed ball position matches the expected position along the socket axis.
- **Files**:
  - PLAN: `ai_records/ball-socket-joints/PLAN.md`
  - ADR: `ai_records/ball-socket-joints/ADR.md`
  - TESTING: `ai_records/ball-socket-joints/TESTING.md`
  - COMMITS: `ai_records/ball-socket-joints/COMMITS.md`

## connector-point-selection-feedback

- **Description**: Improve connector authoring feedback by indicating required sample points and visualizing selected points while creating ball or socket connectors.
- **Date**: 2025-11-30
- **Summary**:
  - Added an in-viewport sampling overlay that shows whether a ball or socket connector is being authored, how many sample points have been selected, how many are required, and a short hint about clicking on the part.
  - Introduced small 3D sample point markers rendered at each clicked position during connector authoring, cleared automatically when sampling completes, modes change, or the selected part changes.
  - Kept connector sampling logic localized to the `Viewport3D` component so the main app state does not need to track low-level sampling details.
- **Files**:
  - PLAN: `ai_records/connector-point-selection-feedback/PLAN.md`
  - ADR: `ai_records/connector-point-selection-feedback/ADR.md`
  - TESTING: `ai_records/connector-point-selection-feedback/TESTING.md`
  - COMMITS: `ai_records/connector-point-selection-feedback/COMMITS.md`

## ball-connector-pivot-rotation

- **Description**: Make part rotation pivot around ball connector centers instead of part origins for parts that have ball connectors.
- **Date**: 2025-11-30
- **Summary**:
  - Updated the main app transform logic so that when a part has one or more ball connectors, rotation edits keep the chosen ball connector's world-space center fixed by adjusting the part's position.
  - Chose the rotation pivot as the currently selected ball connector on the part when available, otherwise the first ball connector defined on that part; parts without ball connectors continue to rotate around their origins.
  - Added a small TypeScript harness that validates the pivot math for single-ball, multi-ball (with selection), and no-ball scenarios.
- **Files**:
  - PLAN: `ai_records/ball-connector-pivot-rotation/PLAN.md`
  - ADR: `ai_records/ball-connector-pivot-rotation/ADR.md`
  - TESTING: `ai_records/ball-connector-pivot-rotation/TESTING.md`
  - COMMITS: `ai_records/ball-connector-pivot-rotation/COMMITS.md`

## local-storage-persistence

- **Description**: Add a first-pass IndexedDB-backed persistence layer so the web app automatically saves and reloads the current project state.
- **Date**: 2025-11-30
- **Summary**:
  - Added effort planning records under `ai_records/local-storage-persistence/`.
  - Implemented a `projectPersistence` module that defines a versioned project snapshot format and uses IndexedDB to store a single "current project", including STL binaries per part.
  - Wired the React `App` component to hydrate initial state from the repository on startup and automatically persist parts, connectors, joints, and selection state with a debounced save.
  - Introduced a Bun-based project persistence harness script and updated the web app README with a short description of local persistence behavior and limitations.
- **Files**:
  - PLAN: `ai_records/local-storage-persistence/PLAN.md`
  - ADR: `ai_records/local-storage-persistence/ADR.md`
  - TESTING: `ai_records/local-storage-persistence/TESTING.md`
  - COMMITS: `ai_records/local-storage-persistence/COMMITS.md`

## extract-business-logic-from-app

- **Description**: Extract joint calculation and transform business logic from App.tsx into dedicated service modules to reduce code debt and increase maintainability.
- **Date**: 2025-12-01
- **Summary**:
  - Created a `services/` directory with three focused modules: `jointCalculations.ts`, `transformUtilities.ts`, and `fileLoadingService.ts`.
  - Extracted 237 lines of business logic from App.tsx, reducing it from 624 to 387 lines (38% reduction).
  - Added comprehensive Bun-based unit tests for all extracted services with full coverage of edge cases.
  - Maintained exact functionality while improving code organization, testability, and preparing for future WASM geometry engine integration.
- **Risks/Follow-ups**:
  - Consider migrating to a proper test framework (Jest/Vitest) for better CI integration
  - Additional refactoring opportunities remain in Viewport3D.tsx (630 lines)
  - Could benefit from state management library (Zustand/Redux) as mentioned in original spec
- **Files**:
  - PLAN: `ai_records/extract-business-logic-from-app/PLAN.md`
  - ADR: `ai_records/extract-business-logic-from-app/ADR.md`
  - TESTING: `ai_records/extract-business-logic-from-app/TESTING.md`
  - COMMITS: `ai_records/extract-business-logic-from-app/COMMITS.md`

## coincident-face-connectors

- **Description**: Add face connectors for aligning planar surfaces between STL parts, enabling pin/slot and general face-to-face assembly.
- **Date**: 2025-12-01
- **Summary**:
  - Implemented face detection using flood-fill algorithm with 5° normal threshold to identify planar regions from single clicks.
  - Added plane fitting using eigenvalue decomposition for accurate face geometry extraction.
  - Created face-face joint calculations supporting gap (normal offset), 2D slide (X/Y), and twist parameters for 4 DOF control.
  - Added face connector visualization with boundary outlines and normal vector arrows.
  - Extended joints panel UI to support both ball-socket and face-face joint types with appropriate parameter controls.
  - Implemented backward-compatible persistence using discriminated union types for joints.
  - Added comprehensive test harness validating all joint calculation scenarios.
- **Key Decisions**:
  - Pivoted from pin/slot specific connectors to general coincident face approach for broader applicability.
  - Used discriminated union types (`type: "ball-socket" | "face-face"`) for type-safe joint handling.
  - Computed consistent basis vectors for slide parameters that work on arbitrary face orientations.
- **Deferred/Follow-ups**:
  - Multi-face constraint solving would require least-squares solver implementation
  - Manual boundary editing for complex face regions
  - Face connector editing after creation
  - Visual feedback during face detection hover
- **Files**:
  - PLAN: `ai_records/coincident-face-connectors/PLAN.md`
  - ADR: `ai_records/coincident-face-connectors/ADR.md`
  - TESTING: `ai_records/coincident-face-connectors/TESTING.md`
  - COMMITS: `ai_records/coincident-face-connectors/COMMITS.md`