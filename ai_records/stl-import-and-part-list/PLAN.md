# Effort: STL Import and Part List

## Problem Statement

The web app currently renders only a demo cube in the Three.js viewport and
does not load real STL files or represent them as “parts” in the UI. To move
toward a usable STL assembler, the app needs to import user-provided STL files
and surface them as selectable parts in both the viewport and a sidebar list.

## Constraints & Assumptions

- Scope is limited to in-memory projects; no persistence (IndexedDB or file
  export) in this effort.
- STL import will support both binary and ASCII STL; if additional edge cases
  arise, they can be handled in later, more robust parser iterations.
- The implementation should be wired into the existing `apps/web` React +
  Three.js scaffold, reusing the current viewport where possible.
- No connector or joint authoring in this effort; we only introduce the notion
  of “parts” and their transforms.
- Keep UI and state minimal but structured so future efforts (connectors,
  joints, persistence) can extend the same models.

## Proposed Approach

1. Introduce a minimal app-level project/part state in `apps/web`:
   - Define a lightweight `Part` model (id, name, and transform/matrix).
   - Manage a list of parts in a simple React state container (local state or
     small store, not yet a full-blown global state library).
2. Add STL import UI to the web app:
   - Provide a file input (and possibly drag-and-drop) in the header or
     sidebar for choosing one or more STL files.
   - For each selected file, parse its contents into geometry and create a
     corresponding `Part` record.
3. Implement a minimal STL loader utility:
   - Detect binary vs ASCII STL where feasible; prioritize binary support.
   - Convert loaded data into `THREE.BufferGeometry` suitable for rendering.
   - Keep this logic in a focused utility module so it can be reused by future
     efforts (e.g., persistence, validation).
4. Render imported parts in the viewport:
   - Replace or augment the existing demo cube with meshes derived from the
     loaded STLs.
   - Apply each part’s transform when positioning meshes; transforms can start
     as identity for this effort.
5. Add a dedicated Parts panel in the sidebar:
   - Display the imported parts in the sidebar with name and simple metadata
     (e.g., triangle count if convenient).
   - Support selecting a part from the list, with selection reflected in the
     viewport via simple but clear visual feedback (e.g., altered material or
     emissive highlight on the selected part).

## Risks / Open Questions

- Binary vs ASCII STL detection: if ASCII support complicates the parser too
  much, we may choose to support only binary STL in this effort and treat
  ASCII as a follow-up.
- Performance for large STLs: this effort will not optimize for very large
  models beyond reasonable Three.js usage, but the loader should avoid
  unnecessary copies where possible.
- Selection UX: initial selection/highlighting may be very simple; richer
  gizmos and transform editing are future work.

## Status

- Status: Approved by user on 2025-11-29.
