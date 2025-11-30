# Local Storage Persistence for Web App

## Problem Statement

The current STL Joint Assembler web app maintains its state (imported parts, per-part transforms, connectors, and joints) purely in memory. Reloading the page or closing the tab loses all progress, which is painful given the click-heavy workflows for defining connectors and joints.

We need a first-pass persistence layer so that users can close and reopen the app and resume work on a single in-browser project without redoing all authoring steps.

## Constraints & Assumptions

- Follow the v1 spec in `ai_records/PROJECT.md` that calls for client-side only persistence using browser storage.
- Start with a single "current project" slot stored locally in the browser; no multi-project management or cloud sync.
- Favor a simple implementation that fits cleanly into the existing React app and can be evolved later toward full project import/export.
- Avoid blocking the UI on storage failures; if persistence is unavailable, the app should still function with in-memory state only.
- Geometry will be reconstructed from stored STL binaries rather than attempting to serialize `THREE.BufferGeometry` directly.

## Proposed Approach

- Introduce a small persistence module (a `ProjectRepository`) in the web app that:
  - Serializes the current project state (parts metadata, transforms, connectors, joints, selection state) into a JSON-friendly shape.
  - Stores STL file bytes per part in IndexedDB, keyed by a stable part-level identifier.
  - Exposes async `saveProject` and `loadProject` functions for the React app.
- Extend the STL loading flow so that when a user imports files, we retain the raw STL `ArrayBuffer` needed for later persistence.
- On app startup:
  - Attempt to load a previously saved project from IndexedDB.
  - If found and valid, reconstruct `Part` objects (including `THREE.BufferGeometry` via the existing STL parser) and `Joint` state, and hydrate the React state.
- On meaningful state changes (importing parts, editing transforms, managing connectors/joints, or selection changes), schedule a save of the current project:
  - Use a small debounce to avoid over-writing IndexedDB on every keystroke.
  - Fail gracefully on errors, logging to the console but not surfacing blocking UI.

## Risks / Open Questions

- Exact mapping between stored STL blobs and parts:
  - For now, we plan one blob per part keyed by part ID; future work may consider deduping identical STLs or sharing geometry across projects.
- Storage limits and performance:
  - Large STL files might exceed reasonable IndexedDB quotas in some browsers; this first pass will not implement quota management, beyond failing gracefully.
- Format evolution:
  - We will encode a simple versioned project format to allow future migrations if the domain model evolves (e.g., adding new connector types or joint fields).
- Future UX:
  - This effort does not introduce explicit "Save" or "Load" buttons or downloadable `.sja.json` files; it focuses solely on automatic local persistence of the current project. Explicit export/import can be a follow-up effort.

