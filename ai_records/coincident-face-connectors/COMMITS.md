# Coincident Face Connectors - Commit Plan

## Planned Commits

1. [x] Add face connector domain models and extend connector types
   - Add `face` to ConnectorType enum
   - Create FaceConnector interface with plane data
   - Update Connector union type
   - Extend Joint model to support face-face joints

2. [x] Implement face detection algorithm with flood-fill expansion
   - Create detectFaceRegion function using 5° threshold
   - Build triangle adjacency data structure
   - Implement boundary polygon extraction
   - Add face detection tests with synthetic meshes

3. [x] Add face connector UI controls and creation mode
   - Add "Add face connector" button to header
   - Implement face connector authoring mode in Viewport3D
   - Show visual feedback during face detection
   - Wire up face connector creation to app state

4. [x] Implement face connector visualization with boundary rendering
   - Create face boundary gizmo component
   - Show detected region with outline and semi-transparent fill
   - Display normal vector arrow
   - Update gizmos on part transforms

5. [x] Add face-face joint calculations with full parameter support
   - Implement face alignment transform computation
   - Add offset (gap) support along normal
   - Add 2D slide support on plane
   - Add twist (rotation) support around normal
   - Create test harness for joint calculations

6. [x] Extend joints panel for face connectors
   - Update connector selection to include face type
   - Add UI controls for offset, slide, and twist
   - Implement joint creation and updates
   - Support face-face joint visualization

7. [ ] Update persistence layer for face connectors and joints
   - Extend serialization for face connector data
   - Update deserialization to handle face connectors
   - Test backward compatibility with existing projects

8. [ ] Add multi-face constraint solving (if time permits)
   - Implement least-squares solver for multiple face pairs
   - Add constraint validation and feedback
   - Test with various constraint scenarios