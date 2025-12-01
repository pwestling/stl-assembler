# Coincident Face Connectors - Architectural Decision Records

## ADR-001: Face Detection Using Flood-Fill vs. Region Growing

### Context
Need to detect planar regions from a single click on a triangle mesh.

### Options Considered
1. **Fixed radius sampling**: Sample triangles within fixed distance from click
2. **Flood-fill with normal threshold**: Expand from clicked triangle to neighbors with similar normals
3. **Region growing with plane fitting**: Iteratively refit plane and include triangles

### Decision
Flood-fill with 5° normal threshold

### Consequences
- Simple to implement and understand
- Fast performance
- May need tuning for different mesh densities
- Clear boundaries at normal discontinuities

## ADR-004: Plane Fitting Method

### Context
Need to fit a plane to detected face region points for accurate normal and position.

### Options Considered
1. Simple 3-point plane (fast but inaccurate)
2. Least squares fit using SVD
3. Least squares fit using eigenvalue decomposition
4. RANSAC for outlier rejection

### Decision
Least squares using covariance matrix eigenvalue decomposition

### Consequences
- Accurate plane fit for all points
- Handles noise well
- More complex than 3-point method
- No outlier rejection (assumed clean geometry)

## ADR-002: Face Connector Data Model

### Context
Need to store face connector geometry data.

### Options Considered
1. Store full boundary polygon
2. Store only plane equation (point + normal)
3. Store plane + bounding box
4. Store plane + representative boundary points

### Decision
Store plane equation + representative boundary points for visualization

### Consequences
- Compact storage
- Can reconstruct approximate boundary for display
- May need to recompute exact boundary if needed later
- Sufficient for joint calculations

## ADR-003: Joint Parameters for Face-Face Connections

### Context
Face joints need more degrees of freedom than ball-socket joints.

### Options Considered
1. Only offset along normal (1 DOF)
2. Offset + twist (2 DOF)
3. Offset + twist + 2D slide (4 DOF)
4. Full 6 DOF transform

### Decision
Offset + twist + 2D slide (4 DOF)

### Consequences
- Covers all practical assembly scenarios
- More complex UI than ball-socket
- Need to carefully order transform operations
- Intuitive for users familiar with CAD constraints

## ADR-005: Joint Type Discrimination

### Context
Need to support both ball-socket and face-face joints in the same system.

### Options Considered
1. Single Joint interface with optional fields
2. Separate BallSocketJoint and FaceFaceJoint types
3. Discriminated union with type field

### Decision
Discriminated union with type field: `type: "ball-socket" | "face-face"`

### Consequences
- Type-safe at compile time
- Easy to add new joint types
- Requires type guards for runtime checks
- Clean separation of joint-specific parameters

## ADR-006: Backward Compatibility for Persistence

### Context
Existing projects have joints without type field (v1 format).

### Options Considered
1. Force migration on load
2. Support both v1 and v2 formats
3. Version the entire database

### Decision
Support both v1 (implicit ball-socket) and v2 (explicit type) formats

### Consequences
- Seamless upgrade for existing users
- Slightly more complex deserialization logic
- No data loss or forced migrations
- Can deprecate v1 support in future

## ADR-007: Face Basis Vector Computation

### Context
Need consistent local coordinate system for slide parameters on arbitrary face orientations.

### Options Considered
1. Use world X/Y axes projected onto face
2. Compute basis from face normal using cross products
3. Use face boundary to determine "up" direction

### Decision
Compute orthogonal basis vectors from face normal using cross products with world up

### Consequences
- Consistent behavior across different face orientations
- slideX always goes "right", slideY always goes "up" relative to view
- May need special handling for near-horizontal faces
- Independent of face boundary shape