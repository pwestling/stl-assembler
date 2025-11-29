# ADR – Per-Part Transforms and Focus

## Decision 1 – Representing Part Transforms

### Context

Parts are currently represented with an id, name, geometry, and triangle count,
but no explicit transform. We need a way to store and edit per-part position
and orientation that will work well with React state and future project
persistence.

### Options Considered

1. Store transforms as Three.js objects (`THREE.Vector3`, `THREE.Euler`) inside
   the `Part` model.
2. Store transforms as plain serializable numeric objects (e.g., `{ x, y, z }`
   for position and rotation).

### Decision

Use plain serializable numeric objects for transforms in the `Part` model:

- `position`: `{ x: number; y: number; z: number }`
- `rotation`: `{ x: number; y: number; z: number }` (degrees)

Three.js vectors/eulers will be constructed and applied within the viewport
component as needed.

### Consequences

- The `Part` model remains simple and easy to serialize in future persistence
  efforts.
- React state changes are straightforward (immutable updates to plain objects).
- The viewport takes on the responsibility of converting degrees to radians for
  Three.js rotation, which slightly increases viewport logic complexity.

## Decision 2 – Implementing Frame Selected Part

### Context

Users need a quick way to center the camera on the currently selected part.
The viewport already uses orbit controls with a fixed target; we now want to
adjust that target and camera position based on the selected part.

### Options Considered

1. Implement framing logic entirely within `Viewport3D`, triggered by a prop
   that changes when the user clicks a "Frame selected" button in the parent.
2. Expose an imperative API from `Viewport3D` via `ref` so the parent can call
   a `frameSelectedPart` method directly.

### Decision

Expose an imperative API from `Viewport3D` using `React.forwardRef` and
`useImperativeHandle`, providing a `frameSelectedPart()` method that frames the
currently selected part (if any) based on its mesh's bounding box.

### Consequences

- The framing behavior lives close to the Three.js objects that it manipulates.
- The parent component (`App`) can host a "Frame selected part" button without
  needing to manage Three.js details.
- This introduces a small amount of imperative React code but keeps the data
  flow clear and localized.

