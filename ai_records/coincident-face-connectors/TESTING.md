# Coincident Face Connectors - Testing Strategy

## Testing Strategy

### 1. Unit Tests

#### Face Detection Algorithm
- Test flood-fill expansion from clicked triangle
- Verify 5° threshold for normal similarity
- Test boundary detection at normal discontinuities
- Test performance on meshes with varying triangle counts
- Edge cases:
  - Single triangle faces
  - Very large planar regions
  - Curved surfaces (should not expand beyond threshold)
  - Disconnected coplanar regions

#### Plane Fitting
- Test plane fitting on detected face regions
- Verify normal direction consistency
- Test with various face orientations and sizes

#### Joint Calculations
- Test single face-pair alignment
  - Normal alignment (opposite directions)
  - Translation to coincidence
  - Offset along normal
  - 2D slide on plane
  - Twist rotation
- Test multi-face constraint solving
  - 2 face pairs (well-constrained)
  - 3+ face pairs (potentially over-constrained)
  - Parallel faces (under-constrained)

### 2. Integration Tests

#### UI Flow
- Click to create face connector
- Visual feedback during face detection
- Connector persistence and display
- Joint creation between face connectors
- Joint parameter adjustment (offset, slide, twist)

#### Visualization
- Face boundary rendering
- Normal vector display
- Gizmo updates with part transforms
- Multi-face joint visualization

### 3. Manual Testing

#### Real-world STL Files
- Test on actual pin/slot geometries
- Test on flat mating surfaces
- Test on complex assemblies with multiple faces
- Performance testing on high-poly models

## Tooling

- Bun test harnesses for geometry algorithms
- React component testing for UI (if time permits)
- Manual testing with sample STL files

## Automation

Tests will run via:
- `bun test` for unit tests in harness files
- Manual verification in browser for integration tests