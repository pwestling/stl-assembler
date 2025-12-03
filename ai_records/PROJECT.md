Here’s a first-pass “real” spec/architecture doc you could hand to a tech lead and start breaking into tickets.

---

# STL Joint Assembler – Product & Architecture Spec (v1)

## 1. Product Brief

### 1.1 Vision

Build a browser-based tool that lets users assemble multipart STL models **by snapping joints together**, not by wrestling with generic 3D transforms.

Instead of using Blender/Fusion to manually rotate/translate parts until pegs roughly fit holes, the user:

* Imports arbitrary STLs (no special authoring required).
* Defines **connectors** (ball/socket, peg/hole) by clicking on geometry.
* Uses those connectors to snap parts together in the obvious way.
* Exports a combined STL that’s **3D-printable**.

### 1.2 Target Users

* **Power hobbyists** printing minis, terrain, kitbash models.
* Comfortable with slicers and basic 3D concepts.
* Want fine control over joints but don’t want to use a full 3D DCC/CAD tool for simple assembly.

---

## 2. Problem, Goals, Non‑Goals

### 2.1 Problem

* Kit-style STLs include multiple parts (torso, head, arms, etc.) and implicit joints (balls, sockets, pegs, holes).
* Today, assembling them means:

  * Importing into Blender/Fusion.
  * Manually positioning + rotating pieces.
  * Performing boolean operations (which may fail on messy meshes) or just trusting overlapping shells.
* This is slow and error-prone; most of the effort is in **precise spatial alignment**, not in creative work.

### 2.2 Goals (v1)

1. **Connector-driven assembly**

   * Let users define joints on arbitrary STLs (no prior metadata) via click-heavy workflows:

     * Ball / socket joints.
     * Cylindrical peg / hole joints.
   * Use heuristics (sphere/cylinder fitting) to compute connector center, axis, and radius.

2. **Snap-based positioning**

   * Assemble parts by **selecting matching connectors** and snapping:

     * Align centers.
     * Align axes.
     * Apply configurable insertion along the axis.
   * Allow full XYZ adjustments when needed.

3. **3D-printable export**

   * Export one STL that:

     * Contains multiple **manifold shells** that intersect in joint regions.
     * Avoids obviously broken STL structures (holes, non-manifold edges, etc.).([FacFox][1])
   * No boolean union / mesh repair in v1; users rely on slicers’ tolerance for overlapping shells and visual inspection. Some slicers/printers treat overlapping solids in one STL as if a boolean union was applied, especially for small objects, but behavior isn’t universal.([Formlabs Community Forum][2])

4. **Client-side only**

   * All processing is in-browser:

     * STLs are never uploaded to a server.
     * Future WASM support is allowed, but still runs on client.

### 2.3 Non‑Goals (v1)

* Automatic discovery of all joints in the model with no user input.
* Boolean union / robust mesh repair / offsetting.
* Printer-specific clearance profiles, materials, or slicer integration.
* Cloud sync, collaboration, or cross-device project storage.
* Reusable, per-kit connector libraries (each project is self-contained).

---

## 3. Scope & Roadmap

### 3.1 v1 Scope

* Import arbitrary STLs (ASCII or binary).
* Visual 3D viewport with:

  * Orbit, pan, zoom camera.
  * Per-part visibility toggles.
* Connector types:

  * `ball`, `socket` (implemented)
  * `face` (implemented for face-to-face joints)
  * `peg`, `hole` (future)
* Joint creation between compatible connectors (ball↔socket, peg↔hole).
* Joint inspector:

  * Offset along axis.
  * Twist (rotation around axis).
  * Quick reset/snap actions.
* Per-part transforms:

  * Translate XYZ.
  * Rotate around axes (gizmo).
* Project persistence:

  * Save/load to browser storage.
  * Export/import project as JSON file.
* STL export:

  * Apply transforms to original high-res meshes.
  * Write combined multi-shell STL (no boolean).

### 3.2 Explicit Future Feature Space

These should be mentioned now and reserved for later milestones:

* **Keyed peg/hole connectors**

  * Distinguish `keyedPeg` / `keyedHole` types (or extension of `peg`/`hole`).
  * Snapping respects discrete rotational positions (e.g., keyed flats, hex).
* **Additional connector types**

  * Flat mating planes.
  * Magnet pockets.
  * “Glue surfaces” and other high-level constraints.
* **Geometry engine (Rust/WASM)**

  * Robust boolean union.
  * Mesh dilation/offset.
  * Decimation / remeshing.
* **Auto-assist joint detection**

  * Propose likely connectors from geometry to reduce manual clicks.
* **Assemblies & hierarchy**

  * Sub-assemblies (e.g., “left arm”, “backpack”).
  * Pose variants based on the same parts.

---

## 4. User Stories

1. **Import and inspect**

   * As a user, I can drag several STLs into the app, see them in the viewport and parts list, and orient the camera to inspect them.

2. **Define ball/socket joint**

   * As a user, I can define a ball connector by clicking multiple points on a spherical joint, and define a socket by clicking points around its opening. The app infers centers and axes.

3. **Define peg/hole joint**

   * As a user, I can define a peg by clicking on the tip and its shoulder face, and define a matching hole by clicking on the hole entrance. The app infers axis and radius.

4. **Snap parts via connectors**

   * As a user, I can select two connectors and create a joint. The app moves/rotates one part so the connectors line up, with a default insertion depth.

5. **Fine-tune joints**

   * As a user, I can adjust how far a peg is pushed into a hole (offset) and rotate the part around the joint axis (twist), with quick reset/snap buttons, while getting live visual feedback.

6. **Manual override**

   * As a user, I can still translate/rotate parts freely if necessary, even after snapping via joints.

7. **Save and return later**

   * As a user, I can save my project, close the browser, and later reload it with parts, connectors, and joints intact.

8. **Export for printing**

   * As a user, I can export a combined STL, load it into my slicer, and see that parts intersect as expected with no obvious printability errors.

---

## 5. Functional Requirements

### 5.1 STL Import

* Must support:

  * Binary STL (required).
  * ASCII STL (nice-to-have; v1 should aim to support both).
* Max practical project size: ~100 MB total STL data (in memory).
* On import:

  * Assign unique part ID and default transform (identity).
  * Insert into Three.js scene as a `Mesh` with `BufferGeometry`.

### 5.2 Viewport & Interaction

* Camera:

  * Orbit around scene center.
  * Pan & zoom.
* Part controls:

  * Toggle visibility.
  * Select part (click in viewport or from list).
* Transform gizmos:

  * Move (XYZ).
  * Rotate (XYZ).
  * Should update part transform matrix and maintain consistency with joints.

### 5.3 Connector Authoring

#### Ball Connector

* UX:

  * User selects part, enters **“Add Ball Connector”** mode.
  * Click 4–8 points on ball surface; app shows markers for each click.
  * Submit to create connector.
* Behavior:

  * Raycast each click to intersect mesh, collect 3D points.
  * Use least-squares sphere fitting to compute center and radius.
  * Store connector (type `ball`) with:

    * `center` (Vec3).
    * `radius` (float).
    * Optional axis (default can be arbitrary for ball-only use).
* Visual:

  * Gizmo showing sphere at center (approx radius), maybe small axis stub.

#### Socket Connector

* UX:

  * User selects part, chooses **“Add Socket Connector”**.
  * Click 2–4 points around socket opening/rim.
* Behavior:

  * Raycast points to 3D.
  * Fit sphere to concave region:

    * Estimate center from best-fit sphere to sample points.
    * Estimate opening axis:

      * Use average of vertex normals around rim or plane fit to rim, axis = plane normal.
  * Store connector (type `socket`) with:

    * `center`, `radius`, `axis`.

#### Peg Connector

* UX:

  * Select part, choose **“Add Peg Connector”**.
  * Click tip face.
  * Click shoulder/coincident face.
* Behavior:

  * At tip:

    * Take raycast hit position + normal.
    * Sample nearby vertices, project onto plane orthogonal to normal, fit circle:

      * `axis` = tip normal (or refined via PCA).
      * `radius` from circle fit.
  * Use line from tip → shoulder hit to validate axis direction and approximate insertion length range.
  * Store `center` at tip or mid-point between tip and shoulder (TBD; pick and document a convention), `axis`, `radius`.

#### Hole Connector

* UX:

  * Select part, choose **“Add Hole Connector”**.
  * Click hole entrance region.
* Behavior:

  * Raycast to get hit position + normal.
  * Sample nearby vertices, fit cylinder:

    * `axis` from normals/PCA.
    * `radius` from projected distances.
  * Store hole `center`, `axis`, `radius`.

### 5.4 Joints & Snapping

#### Joint Creation

* UX:

  * User picks **“Create Joint”**.
  * Either:

    * Click connector A then connector B in viewport, OR
    * Select from connectors list (with type filter).
* Validation:

  * Only allow compatible connector pairs:

    * `ball` ↔ `socket`
    * `face` ↔ `face`
    * `peg` ↔ `hole` (future)
  * Enforce single parent constraint (no cycles in hierarchy)
* Behavior:

  * Compute transform for movable part (e.g., part containing connector A):

    * Align connector centers (possibly minus/plus default insertion).
    * Align axes:

      * For ball/socket: align axis from socket opening to ball center.
      * For peg/hole: align peg axis with hole axis; optionally choose orientation that minimizes rotation angle.
  * Apply transform to `Part` A’s matrix.
  * Create `Joint` record with:

    * `connectorAId`, `connectorBId`.
    * Initial `offset` and `twistDeg` (see below).

#### Joint Inspector

* For a selected joint:

  * Show:

    * Offset slider (mm along axis; signed).
    * Twist slider (deg).
  * Buttons:

    * Reset offset = 0.
    * Reset twist = 0.
    * Snap twist to nearest N degrees (e.g., 45°/90°).
* Implementation detail:

  * For peg/hole:

    * Axis = chosen joint axis (global coordinates).
    * Offset modifies translation along axis.
    * Twist rotates part around axis.

### 5.5 Manual Transforms

* Per-part transform gizmo always available.
* Modifying part transform should:

  * Leave joint data as-is.
  * Joint inspector recomputes offset/twist relative to new orientation (or becomes “out of sync”; decision: either derive on the fly or mark joints as “non-canonical” when transforms deviate too far).

### 5.6 Persistence

#### Project Save

* Project structure:

  * Versioned JSON (see data model).
* Storage:

  * IndexedDB (primary).
  * Optional export as `.sja.json` file for backup.
* Triggers:

  * Manual “Save”.
  * Optional auto-save on significant changes (throttled).

#### Project Load

* From local storage:

  * List existing projects.
  * Load JSON, rehydrate `Part`, `Connector`, `Joint` objects.
* From file:

  * Import `.sja.json`.
  * Load STLs referenced (either:

    * embedded as base64 / binary blob; or
    * referenced by filename and re-asked from user).

### 5.7 STL Export

* Evaluate final transform for each part:

  * Compose base transform with any joint effects (but all should already be baked into part transform).
* Create combined STL:

  * For each part:

    * Apply matrix to all vertices.
  * Write out as one file with multiple shells.
* Requirements:

  * Maintain original triangle topology (no rounding that breaks watertightness).
  * Export in binary STL for size/performance.

---

## 6. Non‑Functional Requirements

* **Performance**

  * Target: Up to ~100 MB total STL data.
  * Interactive camera and transformations at ~30+ FPS on mid-range desktop.
* **Responsiveness**

  * Connector creation and snapping should feel instantaneous (< 200 ms) for typical sizes.
* **Offline**

  * Once loaded, app should work without network:

    * Static assets cached via service worker (stretch).
    * All data stored locally.
* **Supported browsers**

  * Evergreen desktop Chrome, Firefox, Edge.
  * No mobile guarantee for v1; UI should degrade gracefully.
  
* **Architecture Quality**

  * Clean separation of concerns via Domain-Driven Design
  * Comprehensive unit test coverage for domain logic
  * Integration tests for complex workflows
  * E2E tests for critical user journeys
* **Security & privacy**

  * No STL or project data leaves browser.
  * No external network calls on user data.

---

## 7. High-Level Architecture

### 7.1 Tech Stack

* **Language:** TypeScript with strict mode enabled.
* **3D engine:** Three.js with custom abstraction layer.
* **UI framework:** SolidJS (chosen for fine-grained reactivity and better 3D performance).
* **State Management:** Zustand with Immer for immutable updates.
* **Build tooling:** Vite with Bun for package management and testing.
* **Storage:** IndexedDB with repository pattern abstraction.
* **Testing:** Vitest (unit/integration), Playwright (E2E).
* **Code Quality:** Biome for linting/formatting, TypeScript strict checks.

### 7.2 Logical Modules (Domain-Driven Architecture)

1. **Presentation Layer (UI)**

   * SolidJS components with minimal business logic:
     * Viewport3D component (WebGL canvas).
     * Parts panel (list with visibility toggles).
     * Connectors panel (creation and management).
     * Joints panel / inspector (parameters and controls).
   * Dispatches commands to application layer.
   * Subscribes to queries for reactive updates.

2. **Application Layer**

   * **Commands:** Action handlers that orchestrate domain operations:
     * `AddPartCommand`, `CreateJointCommand`, `UpdateJointTransformCommand`.
   * **Queries:** Selectors for computed state:
     * `getVisibleParts()`, `getWorldTransform()`, `getJointHierarchy()`.
   * **Store:** Zustand store with domain entity maps.
   * **Event Bus:** Domain event propagation.

3. **Domain Layer**

   * **Entities:** Core business objects with behavior:
     * `Part` (with local transform, parent joint reference).
     * `Joint` (with parent/child relationships, joint-space transforms).
     * `Connector` (Ball, Socket, Peg, Hole, Face subtypes).
   * **Value Objects:** Immutable data structures:
     * `Transform3D`, `Vector3`, `Quaternion`, `CoordinateFrame`.
     * `JointTransform` (translation + rotation in joint space).
   * **Services:** Domain logic orchestration:
     * `TransformHierarchy` (parent-child transform management).
     * `JointSolver` (connector alignment calculations).
     * `ConnectorDetector` (geometry analysis).

4. **Infrastructure Layer**

   * **3D Rendering:** Three.js abstraction with render-on-demand.
   * **Persistence:** Repository pattern over IndexedDB.
   * **STL Processing:** Parser with future WASM integration points.
   * **Geometry Engine:** TypeScript implementations with WASM-ready interfaces.

### 7.3 Geometry Engine (TS implementation, WASM-ready)

   ```ts
   interface Vec3 { x: number; y: number; z: number; }

   interface Sphere { center: Vec3; radius: number; }
   interface Cylinder { center: Vec3; axis: Vec3; radius: number; }

   interface GeometryEngine {
     fitSphere(points: Vec3[]): Sphere;
     fitCylinder(points: Vec3[]): Cylinder;
     // Future:
     // booleanUnion(meshes: MeshHandle[]): MeshHandle;
     // dilateMesh(mesh: MeshHandle, epsilon: number): MeshHandle;
     // decimateMesh(mesh: MeshHandle, ratio: number): MeshHandle;
   }
   ```

   * v1: implemented in TS using linear algebra.
   * vFuture: swap implementations to a Rust/WASM module that exposes the same interface.

5. **Persistence Layer**

   * `ProjectRepository`:

     * `save(project: Project): Promise<void>`
     * `load(id: string): Promise<Project | null>`
     * `list(): Promise<ProjectSummary[]>`
   * Uses IndexedDB; can serialize/deserialize STL binary blobs if embedding them.

---

## 8. Data Model (v1)

TypeScript-ish definitions:

```ts
type ConnectorType = "ball" | "socket" | "face" | "peg" | "hole"; // extensible

interface Part {
  id: string;
  name: string;
  stlSourceId: string;         // key into STL store
  localTransform: number[];    // 4x4 matrix relative to parent (via joint)
  parentJointId: string | null; // null for root parts
}

interface Connector {
  id: string;
  partId: string;
  type: ConnectorType;
  center: [number, number, number];  // in part's local space
  axis: [number, number, number];    // normalized direction vector
  radius?: number;                   // sphere or cylinder radius
  // Face connectors also have:
  boundarySamples?: Array<[number, number, number]>; // for visualization
  // Future fields for keyed connectors:
  // keyProfileId?: string;
  // snapAnglesDeg?: number[];
}

interface Joint {
  id: string;
  parentPartId: string;     // the fixed/parent part
  childPartId: string;      // the moving/child part  
  parentConnectorId: string; // connector on parent part
  childConnectorId: string;  // connector on child part
  // Transform in joint coordinate space:
  jointTransform: {
    translation: [number, number, number]; // offset in joint coordinates
    rotation: [number, number, number];    // euler angles or quaternion
  };
}

interface Project {
  version: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  parts: Part[];
  connectors: Connector[];
  joints: Joint[];
  // future: view state, units, printer profile, etc.
}
```

Internal STL storage:

```ts
interface StlSource {
  id: string;
  name: string;
  data: ArrayBuffer;     // binary STL
  // or external reference metadata if not embedded
}
```

---

## 9. Geometry & Math Details (Implementation Notes)

### 9.1 Sphere Fitting (Ball/Socket)

* Given points ( p_i \in \mathbb{R}^3 ), find sphere center ( c ) and radius ( r ) minimizing:

  [
  \sum_i (|p_i - c| - r)^2
  ]

* Use algebraic least squares approximation:

  * Solve linear system based on ( |p_i|^2 ) expansion.
  * For v1, standard numeric stability is fine (few points, relatively small sets).

* For sockets, center is inside solid; for balls, center is near visible ball.

### 9.2 Cylinder Fitting (Peg/Hole)

* Approach for v1:

  * For peg tip / hole entrance:

    * Use hit normal as initial axis.
    * Sample neighbors in a small radius.
    * Project points onto plane perpendicular to axis.
    * Fit 2D circle → radius; refine axis via PCA if needed.
* Cylinder axis direction is consistent, but sign may be flipped; choose sign such that axis points “outward” from part (based on click vs local geometry).

### 9.3 Transform Hierarchy System

The application uses a parent-child hierarchy for transforms, similar to 3D software like Blender:

* **Local Transforms:** Each part stores its transform relative to its parent (not world space).
* **Parent-Child Relationships:** Joints define which part is the parent and which is the child.
* **World Transform Computation:** Calculated by composing transforms up the hierarchy.
* **Root Parts:** Parts with no parent joint use their local transform as world transform.

Benefits:
* Joint adjustments only modify the joint transform, not part transforms.
* Moving a parent automatically moves all descendants.
* Multiple joints can be adjusted independently without interference.

### 9.4 Joint Coordinate Systems

Each joint type defines its own coordinate system:

* **Ball-Socket Joint:**
  * Origin: Ball/socket center
  * Z-axis: From ball center through socket opening  
  * X/Y axes: Perpendicular plane for rotation

* **Peg-Hole Joint:**
  * Origin: Peg tip or hole entrance
  * Z-axis: Along peg/hole axis (insertion direction)
  * X/Y axes: Perpendicular to insertion axis

* **Face-Face Joint (implemented):**
  * Origin: Face centroid
  * Z-axis: Face normal
  * X-axis: Aligned with longest edge or primary feature

All joints support full 6DOF transforms in their coordinate space.

### 9.5 Joint Transform Computation

Given:

* Part A with connector CA.
* Part B with connector CB.
* We choose to move A.

Steps:

1. Define transform from CA’s local frame to world.
2. Define target frame from CB (center + axis).
3. Compute rotation:

   * ( R = \text{rotationMatrix}(CA.axis, CB.axis) ).
4. Compute translation:

   * Start with aligning centers: ( T = CB.center - R(CA.center) ).
   * Then add offset along axis: ( T += CB.axis * offset ).
5. Apply rotation+translation to Part A’s transform matrix.

Twist:

* Twist is additional rotation around joint axis applied after alignment.

**Transform Hierarchy Flow:**
1. Parent part world transform is known (or computed recursively)
2. Parent connector frame is transformed to world space
3. Joint transform is applied in joint coordinate space
4. Child's required local transform is calculated to align its connector
5. All descendants update their world transforms accordingly

---

## 10. UX / Interaction Outline

High level layout (for tech lead, not pixel-exact):

* **Left pane:** Parts list

  * Part names, visibility toggles.
  * Buttons:

    * “Add connector” → opens sub-menu.
* **Center:** 3D viewport

  * Three.js canvas.
  * Overlays:

    * Connector gizmos (little spheres/cylinders).
    * Selected joint visual (highlighted connectors + line).
* **Right pane:** Context panel

  * Tabs: `Connectors`, `Joints`, `Transform`.
  * `Connectors` tab:

    * List connectors per part.
    * Add/delete connectors.
  * `Joints` tab:

    * List joints.
    * Inspector (offset, twist, quick actions).
  * `Transform` tab:

    * Numeric transform fields for selected part.

Modes:

* **Idle/Select**
* **Add Connector – Ball**
* **Add Connector – Socket**
* **Add Connector – Peg**
* **Add Connector – Hole**
* **Create Joint**

Mode is visible in a small status/breadcrumb bar; ESC to cancel.

---

## 11. Persistence & File Format Strategy

* **Local storage**

  * Use IndexedDB for:

    * Project JSON.
    * STL blobs (if embedded).

* **Export project**

  * Produces `.sja.json`:

    * Option A: embed STL data as base64 blobs.
    * Option B: only store references (filenames) and require user to re-select STLs when loading.
  * For v1, Option B is simpler and likely acceptable:

    * Users typically have the original STLs locally anyway.

* **Import project**

  * If STLs not embedded:

    * Prompt user to provide STLs matching expected filenames/IDs.
    * Basic validation (e.g., triangle count, bounding box) to ensure they match reasonably.

---

## 12. Extensibility Notes (Keyed Pegs, WASM, etc.)

### 12.1 Keyed Pegs

Design now so it’s easy to introduce:

* `ConnectorType` can be extended with `"keyedPeg"` and `"keyedHole"`.
* `Connector` can hold additional properties:

  * `keyProfileId: string` (e.g., `"D-flat"`, `"hex6"`).
  * `snapAnglesDeg: number[]`.
* Joint solver can use `snapAnglesDeg` to quantize twist to nearest valid orientation.

### 12.2 WASM Geometry Engine

* The `GeometryEngine` interface isolates heavy geometry ops.
* Future Rust implementation:

  * Expose WASM functions:

    * `fit_sphere(points: Float32Array) -> { center, radius }`
    * etc.
  * JS adapter implements `GeometryEngine` using WASM exports.
* App-side logic remains unchanged; only the engine implementation swaps.

---

## 13. Implementation Plan (Milestones)

**Milestone 1 – Skeleton & Import**

* Project skeleton (TS, build pipeline).
* Three.js viewport with camera controls.
* Load one STL and display it.
* Basic part list.

**Milestone 2 – Multi-part & Selection**

* Multiple STLs import & listing.
* Click-to-select part (viewport + list).
* Transform gizmo for translation/rotation.

**Milestone 3 – Connector Authoring**

* Implement connector data model.
* Implement ball connector creation (multi-click + sphere fit).
* Render connector gizmos.
* Add socket, peg, hole connector creation flows.

**Milestone 4 – Joints & Snapping**

* Implement joint data model.
* Create joints between connectors.
* Joint solver for:

  * ball↔socket.
  * peg↔hole.
* Joint inspector UI (offset, twist, reset/snap).

**Milestone 5 – Persistence**

* Implement IndexedDB-backed `ProjectRepository`.
* Save/load projects from local storage.
* Export/import `.sja.json` with metadata + filename references.

**Milestone 6 – Export STL**

* Apply transforms and export combined STL (binary).
* Basic validation:

  * Triangle count.
  * Non-infinite values.
* Manual QA: import into common slicers and verify behavior.

**Milestone 7 – Polish**

* Error handling & user feedback.
* Undo/redo (if time permits).
* Performance passes (avoid duplicate geometry, throttled re-renders).

---

## 14. Risks & Open Questions

**Risks**

* Geometry heuristics may fail for:

  * Very noisy/irregular joint geometry.
  * Multi-material or decorative geometry around joints.
* Overlapping shells:

  * Some slicers handle overlapping shells as union; others may create messy toolpaths or require explicit merging.([Formlabs Community Forum][2])
* STL size:

  * 100 MB is feasible but still heavy; we must avoid O(N²) passes and unnecessary copies.

**Mitigations**

* Provide:

  * Clear visual feedback on connector detection (debug overlays).
  * Simple “fallback” workflow:

    * Users can ignore connectors and just use manual transforms.
* Document expectations:

  * Recommend checking exported STL in user’s slicer, plus optional external repair tool if required.([Meshmixer][3])

**Open questions (for later, not blocking v1)**

* Exact UX for re-linking STLs on project import.
* How aggressively to support mobile/tablet.
* How much we want to invest in internal STL validation/repair vs delegating to external tools.

---

You can give this to a tech lead and start turning it into issues: one epic per milestone, then break into story tickets (import, sphere fit, cylinder fit, joint solver, storage, export, etc.).

[1]: https://facfox.com/docs/kb/the-most-common-stl-file-errors-you-will-meet-in-3d-printing-process?utm_source=chatgpt.com "The Most Common STL File Errors You Will Meet in 3D ..."
[2]: https://forum.formlabs.com/t/are-there-any-issues-with-overlapping-solid-objects/8986?utm_source=chatgpt.com "Are there any issues with overlapping solid objects?"
[3]: https://meshmixer.org/make-solid-demystified-preserve-detail-kill-self%E2%80%91intersections/?utm_source=chatgpt.com "“Make Solid” Demystified: Preserve Detail, Kill Self‑Intersections"
