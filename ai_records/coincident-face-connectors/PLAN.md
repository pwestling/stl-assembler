# Coincident Face Connectors - Implementation Plan

## Title
Add coincident face connectors to enable general planar mating between parts

## Problem Statement
The STL Joint Assembler currently only supports ball/socket connectors. We need a more general solution that can handle various assembly scenarios including:
- Pin/slot assemblies (align bottom of pin with bottom of slot)
- Flat surface mating
- Non-cylindrical features with multiple alignment faces
- Any scenario where parts need to touch at specific planar surfaces

## Constraints & Assumptions
- Following the existing patterns established for ball/socket connectors
- A "coincident face" connector represents a logical planar region (many coplanar triangles)
- Users click on any triangle within a planar region
- System detects the full extent of the planar face by expanding from click point
- Face boundaries determined by normal vector discontinuities (edge detection)
- Joints between coincident faces will solve for the transform that makes the planes touch
- For complex alignments, users can create multiple coincident face pairs

## Proposed Approach
1. **Domain Models**: Add `coincidentFace` connector type with plane geometry data (point on plane, normal vector)

2. **Geometry Utilities**: 
   - **Face Region Detection**:
     - Start from clicked triangle and fit initial plane to local area
     - Expand outward using flood-fill approach on mesh triangles
     - Include adjacent triangles whose normals align with fitted plane (within threshold, e.g., 5-10 degrees)
     - Stop at edges where normal changes significantly (face boundaries)
     - Return boundary polygon and refined plane parameters
   - **Plane Fitting**: Use existing algorithm but apply to full detected region
   - **Normal Direction**: Ensure consistent "outward" orientation

3. **UI Integration**:
   - Add "Add face connector" button to the header
   - Click-based authoring: user clicks on a face, we sample nearby points and fit plane
   - Show plane normal and outline during creation

4. **Visualization**: 
   - Show detected face boundary as outlined polygon
   - Fill with semi-transparent color to indicate selected region
   - Display normal vector as arrow from face center
   - Gizmo automatically sized to match detected face extent

5. **Joint Support**: 
   - Create joints between two coincident face connectors
   - Solve for transform that aligns planes (make normals opposite, minimize distance)
   - For single face pair: 
     - Align normals (flip one)
     - Translate to make planes coincident
     - Allow rotation around normal (twist)
     - Allow slide along plane (2D offset)
   - For multiple face pairs: solve constrained optimization problem

6. **Multi-Face Constraint Solving**:
   - When parts have multiple coincident face joints, solve for the unique transform
   - Start with first face pair for initial alignment
   - Use least-squares to minimize distances to remaining face pairs
   - Provide feedback if constraints are over-constrained or impossible

## Risks / Open Questions
1. **Face Detection**: 
   - Normal threshold for coplanarity needs tuning (too strict = fragmented faces, too loose = merge distinct faces)
   - Complex geometry might have ambiguous boundaries
   - Performance of flood-fill on large meshes

2. **Normal Direction**: Ensuring consistent "outward" normals might require heuristics or user adjustment

3. **Multi-Constraint Solving**: 
   - Over-constrained systems (3+ non-parallel faces) may have no exact solution
   - Under-constrained systems may need additional user input
   - Need good error visualization when constraints conflict

4. **UI Complexity**: Managing multiple face pairs might need new UI patterns

5. **Performance**: Constraint solving for multiple faces needs to be interactive

## Questions for User
1. What normal angle threshold should we use for face detection (e.g., triangles within 5° are same face)?
2. For face joints, should we support:
   - Offset along normal (gap between faces)?
   - 2D slide along the plane?
   - Just rotation around normal (twist)?
3. How should we visualize detected face boundaries during creation?
4. Should users be able to manually adjust detected face boundaries if needed?

Status: Approved by user on 2025-12-01