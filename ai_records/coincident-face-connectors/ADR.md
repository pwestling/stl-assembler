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