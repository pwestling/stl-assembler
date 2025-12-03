# STL Assembler - New Architecture Design

## Executive Summary

This document outlines a complete architectural redesign of the STL Assembler application, addressing the current codebase's maintainability issues while setting up a foundation for advanced features like STL dilation and boolean operations. The new architecture emphasizes:

- Clean separation of concerns through Domain-Driven Design
- Comprehensive testing at all levels
- Type-safe, functional programming patterns
- Event-driven state management
- Modular, extensible design

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Presentation Layer                          │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │   UI Shell  │ │   Viewport   │ │   Panels    │ │   Dialogs   │ │
│  │  (App.tsx)  │ │ (WebGL/Three)│ │(Parts/Joints)│ │  (Modals)   │ │
│  └─────────────┘ └──────────────┘ └─────────────┘ └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Application Layer                            │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │   Commands  │ │   Queries    │ │    Store    │ │   Events    │ │
│  │  (Actions)  │ │  (Selectors) │ │   (State)   │ │   (Bus)     │ │
│  └─────────────┘ └──────────────┘ └─────────────┘ └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           Domain Layer                               │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │   Entities  │ │    Value     │ │   Domain    │ │   Domain    │ │
│  │(Part,Joint) │ │   Objects    │ │  Services   │ │   Events    │ │
│  └─────────────┘ └──────────────┘ └─────────────┘ └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Infrastructure Layer                          │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────┐ ┌─────────────┐ │
│  │ Persistence │ │     STL      │ │  Geometry   │ │   WebGL     │ │
│  │ (IndexedDB) │ │   Parser     │ │   Engine    │ │  Renderer   │ │
│  └─────────────┘ └──────────────┘ └─────────────┘ └─────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Core Framework
**SolidJS** - Chosen over React for:
- Fine-grained reactivity without virtual DOM overhead
- Better performance for complex 3D scenes
- Simpler mental model for reactive updates
- Smaller bundle size
- TypeScript-first design

### State Management
**Zustand** with **Immer** - Provides:
- Simple, TypeScript-friendly API
- Built-in devtools support
- Middleware for persistence and logging
- Immutable updates with Immer
- Works seamlessly with SolidJS

### 3D Rendering
**Three.js** - Continue using but with:
- Custom abstraction layer for better testability
- Render-on-demand instead of continuous rendering
- Object pooling for performance
- Proper disposal and memory management

### Geometry Processing
**Custom TypeScript Implementation** initially, with option to add:
- **WASM modules** for performance-critical operations (STL dilation, boolean ops)
- **Web Workers** for background processing

### Build System
- **Vite** - Fast builds with excellent DX
- **Bun** - Package management and test runner
- **TypeScript 5.x** - Strict mode with all checks enabled
- **Biome** - Fast linting and formatting

### Testing
- **Vitest** - Unit and integration tests
- **Testing Library** - Component testing
- **Playwright** - E2E tests
- **Mock Service Worker (MSW)** - API mocking

## Detailed Architecture

### 1. Domain Layer

The domain layer contains the core business logic, independent of any framework or UI concerns.

#### Transform System

The transform system is hierarchical, similar to scene graphs in 3D engines like Blender. Each part stores its transform relative to its parent (if any), and joints define the parent-child relationships.

```typescript
// domain/value-objects/Transform3D.ts
export class Transform3D {
  constructor(
    public readonly position: Vector3,
    public readonly rotation: Quaternion,
    public readonly scale: Vector3 = Vector3.ONE
  ) {}

  // Immutable operations
  translate(delta: Vector3): Transform3D
  rotate(quaternion: Quaternion): Transform3D
  rotateAroundPoint(point: Vector3, quaternion: Quaternion): Transform3D
  compose(other: Transform3D): Transform3D
  inverse(): Transform3D
  
  // Conversions
  toMatrix4(): Matrix4
  static fromMatrix4(matrix: Matrix4): Transform3D
  static identity(): Transform3D
}

// domain/value-objects/CoordinateFrame.ts
export class CoordinateFrame {
  constructor(
    public readonly origin: Vector3,
    public readonly xAxis: Vector3,
    public readonly yAxis: Vector3,
    public readonly zAxis: Vector3
  ) {}
  
  // Ensure orthonormal basis
  static fromOriginAndAxes(
    origin: Vector3,
    xAxis: Vector3,
    yAxis: Vector3
  ): CoordinateFrame {
    const x = xAxis.normalize()
    const z = x.cross(yAxis).normalize()
    const y = z.cross(x).normalize()
    return new CoordinateFrame(origin, x, y, z)
  }
  
  // Convert between frames
  toWorldTransform(): Transform3D
  static fromTransform(transform: Transform3D): CoordinateFrame
  
  // Transform points/vectors between frames
  transformPointToWorld(localPoint: Vector3): Vector3
  transformPointFromWorld(worldPoint: Vector3): Vector3
  transformVectorToWorld(localVector: Vector3): Vector3
}
```

#### Entities

```typescript
// domain/entities/Part.ts
export class Part {
  constructor(
    public readonly id: PartId,
    private geometry: PartGeometry,
    private localTransform: Transform3D,  // Transform relative to parent
    private parentJointId: JointId | null,  // Joint that makes this a child
    private connectors: Map<ConnectorId, Connector>,
    private metadata: PartMetadata
  ) {}

  // Commands - return new instances
  addConnector(connector: Connector): Part
  removeConnector(connectorId: ConnectorId): Part
  setLocalTransform(transform: Transform3D): Part
  setParentJoint(jointId: JointId | null): Part
  
  // Queries
  getLocalTransform(): Transform3D
  getParentJointId(): JointId | null
  isRoot(): boolean { return this.parentJointId === null }
  getConnector(id: ConnectorId): Connector | undefined
  getConnectorsByType<T extends ConnectorType>(type: T): Connector<T>[]
  getBoundingBox(worldTransform: Transform3D): BoundingBox
  getTriangleCount(): number
  
  // Get connector position/orientation in part's local space
  getConnectorFrame(connectorId: ConnectorId): CoordinateFrame | null
  
  // Domain logic
  canConnectTo(other: Part, via: ConnectorPair): boolean
  getValidConnectorPairs(other: Part): ConnectorPair[]
}

// domain/entities/Joint.ts
export class Joint {
  constructor(
    public readonly id: JointId,
    private readonly parentPartId: PartId,  // The fixed/parent part
    private readonly childPartId: PartId,   // The moving/child part
    private readonly parentConnectorId: ConnectorId,
    private readonly childConnectorId: ConnectorId,
    private jointTransform: JointTransform,  // Transform in joint space
    private metadata: JointMetadata
  ) {}

  // Commands
  updateJointTransform(transform: JointTransform): Joint
  
  // Queries
  getParentPartId(): PartId { return this.parentPartId }
  getChildPartId(): PartId { return this.childPartId }
  getJointTransform(): JointTransform { return this.jointTransform }
  getJointCoordinateFrame(parts: Map<PartId, Part>): CoordinateFrame
  
  // Calculate child's local transform relative to parent
  calculateChildLocalTransform(
    parts: Map<PartId, Part>,
    parentWorldTransform: Transform3D
  ): Transform3D {
    const parentPart = parts.get(this.parentPartId)!
    const childPart = parts.get(this.childPartId)!
    
    // Get parent connector in parent's local space
    const parentConnectorFrame = parentPart.getConnectorFrame(this.parentConnectorId)!
    
    // Transform to world space
    const parentConnectorWorld = parentWorldTransform.compose(
      parentConnectorFrame.toTransform3D()
    )
    
    // Apply joint transform in joint coordinate space
    const jointFrame = this.getJointCoordinateFrame(parts)
    const jointTransformWorld = jointFrame.toWorldTransform()
      .compose(this.jointTransform.toTransform3D())
    
    // Get child connector in child's local space
    const childConnectorFrame = childPart.getConnectorFrame(this.childConnectorId)!
    
    // Calculate transform that aligns child connector with joint transform result
    // childWorld = parentWorld * childLocal
    // childWorld * childConnectorLocal = jointTransformWorld
    // Therefore: childLocal = parentWorld^-1 * jointTransformWorld * childConnectorLocal^-1
    
    const childConnectorInverse = childConnectorFrame.toTransform3D().inverse()
    const childLocal = parentWorldTransform.inverse()
      .compose(jointTransformWorld)
      .compose(childConnectorInverse)
    
    return childLocal
  }
}

// domain/value-objects/JointTransform.ts
export class JointTransform {
  constructor(
    // Translation in joint coordinate space
    public readonly translation: Vector3,
    // Rotation in joint coordinate space (euler angles or quaternion)
    public readonly rotation: Quaternion,
    // Optional limits for each axis
    public readonly limits?: JointLimits
  ) {}
  
  // Apply limits if defined
  applyLimits(): JointTransform
  
  // Convert to standard Transform3D
  toTransform3D(): Transform3D
}

// domain/value-objects/JointLimits.ts
export interface JointLimits {
  translationMin: Vector3
  translationMax: Vector3
  rotationMin: Vector3  // Euler angles
  rotationMax: Vector3  // Euler angles
}
```

#### Value Objects

```typescript
// domain/value-objects/Transform3D.ts
export class Transform3D {
  constructor(
    public readonly position: Vector3,
    public readonly rotation: Quaternion,
    public readonly scale: Vector3 = Vector3.ONE
  ) {}

  // Immutable operations
  translate(delta: Vector3): Transform3D
  rotate(quaternion: Quaternion): Transform3D
  rotateAroundPoint(point: Vector3, quaternion: Quaternion): Transform3D
  compose(other: Transform3D): Transform3D
  inverse(): Transform3D
  
  // Conversions
  toMatrix4(): Matrix4
  static fromMatrix4(matrix: Matrix4): Transform3D
}

// domain/value-objects/Connector.ts
export abstract class Connector<T extends ConnectorType = ConnectorType> {
  constructor(
    public readonly id: ConnectorId,
    public readonly partId: PartId,
    public readonly type: T,
    public readonly label: string
  ) {}
  
  abstract getAttachmentPoint(): Vector3
  abstract getAttachmentFrame(): CoordinateFrame
  abstract canConnectTo(other: Connector): boolean
}

export class BallConnector extends Connector<'ball'> {
  constructor(
    id: ConnectorId,
    partId: PartId,
    label: string,
    private readonly sphere: Sphere
  ) {
    super(id, partId, 'ball', label)
  }
  
  getAttachmentPoint(): Vector3 { return this.sphere.center }
  
  getAttachmentFrame(): CoordinateFrame {
    // For ball connectors:
    // Origin: sphere center
    // Z-axis: from center to nearest surface feature
    // X,Y: perpendicular plane for free rotation
    const origin = this.sphere.center
    
    // In practice, we'd analyze nearby geometry to find a sensible Z direction
    // For now, use a default up vector
    const zAxis = Vector3.UP
    const xAxis = zAxis.cross(Vector3.FORWARD).normalize()
    const yAxis = zAxis.cross(xAxis)
    
    return new CoordinateFrame(origin, xAxis, yAxis, zAxis)
  }
  
  canConnectTo(other: Connector): boolean {
    return other.type === 'socket' && 
           other.getRadius() >= this.sphere.radius * 0.95
  }
}

export class SocketConnector extends Connector<'socket'> {
  constructor(
    id: ConnectorId,
    partId: PartId,
    label: string,
    private readonly socket: SocketGeometry
  ) {
    super(id, partId, 'socket', label)
  }
  
  getAttachmentPoint(): Vector3 { return this.socket.center }
  
  getAttachmentFrame(): CoordinateFrame {
    // For socket connectors:
    // Origin: socket center
    // Z-axis: along socket axis (insertion direction)
    // X,Y: perpendicular to insertion axis
    const origin = this.socket.center
    const zAxis = this.socket.axis.normalize()
    
    // Create perpendicular X,Y axes
    const tempVector = Math.abs(zAxis.dot(Vector3.UP)) < 0.9 
      ? Vector3.UP 
      : Vector3.RIGHT
    const xAxis = tempVector.cross(zAxis).normalize()
    const yAxis = zAxis.cross(xAxis)
    
    return new CoordinateFrame(origin, xAxis, yAxis, zAxis)
  }
  
  canConnectTo(other: Connector): boolean {
    return other.type === 'ball' && 
           this.socket.radius >= other.getRadius() * 0.95
  }
  
  getRadius(): number { return this.socket.radius }
}

export class FaceConnector extends Connector<'face'> {
  constructor(
    id: ConnectorId,
    partId: PartId,
    label: string,
    private readonly plane: Plane,
    private readonly boundarySamples: Vector3[]
  ) {
    super(id, partId, 'face', label)
  }
  
  getAttachmentPoint(): Vector3 {
    // Centroid of boundary samples
    return Vector3.average(this.boundarySamples)
  }
  
  getAttachmentFrame(): CoordinateFrame {
    // For face connectors:
    // Origin: face centroid
    // Z-axis: face normal (outward)
    // X-axis: aligned with longest edge or primary feature
    const origin = this.getAttachmentPoint()
    const zAxis = this.plane.normal
    
    // Find X-axis by analyzing boundary samples
    // (simplified: use direction to furthest point)
    let maxDist = 0
    let furthestPoint = this.boundarySamples[0]
    for (const point of this.boundarySamples) {
      const dist = point.distanceTo(origin)
      if (dist > maxDist) {
        maxDist = dist
        furthestPoint = point
      }
    }
    
    const toFurthest = furthestPoint.subtract(origin)
    const xAxis = toFurthest.subtract(
      zAxis.multiply(toFurthest.dot(zAxis))
    ).normalize()
    const yAxis = zAxis.cross(xAxis)
    
    return new CoordinateFrame(origin, xAxis, yAxis, zAxis)
  }
  
  canConnectTo(other: Connector): boolean {
    return other.type === 'face'
  }
}
```

#### Domain Services

```typescript
// domain/services/TransformHierarchy.ts
export class TransformHierarchy {
  constructor(
    private parts: Map<PartId, Part>,
    private joints: Map<JointId, Joint>
  ) {}
  
  // Get world transform by traversing up the hierarchy
  getWorldTransform(partId: PartId): Transform3D {
    const part = this.parts.get(partId)
    if (!part) throw new Error(`Part ${partId} not found`)
    
    // Base case: root part
    if (part.isRoot()) {
      return part.getLocalTransform()
    }
    
    // Recursive case: compose with parent's world transform
    const parentJointId = part.getParentJointId()
    const joint = this.joints.get(parentJointId!)
    if (!joint) throw new Error(`Joint ${parentJointId} not found`)
    
    const parentWorldTransform = this.getWorldTransform(joint.getParentPartId())
    const childLocalTransform = joint.calculateChildLocalTransform(
      this.parts,
      parentWorldTransform
    )
    
    return parentWorldTransform.compose(childLocalTransform)
  }
  
  // Get all descendants of a part
  getDescendants(partId: PartId): Set<PartId> {
    const descendants = new Set<PartId>()
    
    for (const joint of this.joints.values()) {
      if (joint.getParentPartId().equals(partId)) {
        const childId = joint.getChildPartId()
        descendants.add(childId)
        // Recursively add all descendants
        for (const descendant of this.getDescendants(childId)) {
          descendants.add(descendant)
        }
      }
    }
    
    return descendants
  }
  
  // Update world transform and propagate to children
  setWorldTransform(partId: PartId, worldTransform: Transform3D): Map<PartId, Transform3D> {
    const updates = new Map<PartId, Transform3D>()
    const part = this.parts.get(partId)
    if (!part) return updates
    
    if (part.isRoot()) {
      // For root parts, world transform = local transform
      updates.set(partId, worldTransform)
    } else {
      // For child parts, calculate required local transform
      const parentJoint = this.joints.get(part.getParentJointId()!)
      if (!parentJoint) return updates
      
      const parentWorldTransform = this.getWorldTransform(parentJoint.getParentPartId())
      const requiredLocal = parentWorldTransform.inverse().compose(worldTransform)
      updates.set(partId, requiredLocal)
    }
    
    // Propagate to all descendants
    const descendants = this.getDescendants(partId)
    for (const descendantId of descendants) {
      const descendantWorld = this.getWorldTransform(descendantId)
      updates.set(descendantId, descendantWorld)
    }
    
    return updates
  }
}

// domain/services/JointCoordinateSystem.ts
export class JointCoordinateSystem {
  // Get the coordinate frame for a joint based on connector geometry
  static getJointFrame(
    joint: Joint,
    parts: Map<PartId, Part>
  ): CoordinateFrame {
    const parentPart = parts.get(joint.getParentPartId())
    const parentConnector = parentPart?.getConnector(joint.parentConnectorId)
    
    if (!parentPart || !parentConnector) {
      throw new Error('Invalid joint: missing parent part or connector')
    }
    
    // Get the parent connector's frame in world space
    const parentWorldTransform = /* get from hierarchy */
    const parentConnectorFrame = parentConnector.getAttachmentFrame()
    
    // Different joint types may define their coordinate systems differently
    switch (parentConnector.type) {
      case 'ball':
        return this.getBallJointFrame(parentConnector, parentWorldTransform)
      case 'socket':
        return this.getSocketJointFrame(parentConnector, parentWorldTransform)
      case 'face':
        return this.getFaceJointFrame(parentConnector, parentWorldTransform)
      default:
        throw new Error(`Unknown connector type: ${parentConnector.type}`)
    }
  }
  
  private static getBallJointFrame(
    connector: BallConnector,
    parentTransform: Transform3D
  ): CoordinateFrame {
    // Ball joint: origin at ball center
    // X-axis: towards nearest vertex/feature
    // Y-axis: perpendicular to X in a consistent direction
    // Z-axis: X × Y
  }
  
  private static getSocketJointFrame(
    connector: SocketConnector,
    parentTransform: Transform3D
  ): CoordinateFrame {
    // Socket joint: origin at socket center
    // Z-axis: along socket axis (insertion direction)
    // X,Y axes: perpendicular to Z, aligned with part features
  }
  
  private static getFaceJointFrame(
    connector: FaceConnector,
    parentTransform: Transform3D
  ): CoordinateFrame {
    // Face joint: origin at face centroid
    // Z-axis: face normal
    // X-axis: aligned with longest edge or feature
    // Y-axis: Z × X
  }
}

// domain/services/JointSolver.ts
export class JointSolver {
  solve(
    joint: Joint,
    parentPart: Part,
    childPart: Part,
    transformHierarchy: TransformHierarchy
  ): Transform3D {
    // Get joint coordinate frame
    const jointFrame = JointCoordinateSystem.getJointFrame(
      joint,
      new Map([[parentPart.id, parentPart], [childPart.id, childPart]])
    )
    
    // Apply joint transform in joint space
    const jointTransform = joint.getJointTransform().toTransform3D()
    const transformedFrame = jointFrame.toWorldTransform()
      .compose(jointTransform)
    
    // Calculate child connector's required position/orientation
    const childConnector = childPart.getConnector(joint.childConnectorId)
    const childConnectorFrame = childConnector.getAttachmentFrame()
    
    // Solve for child part transform that aligns connectors
    return this.alignConnectors(
      transformedFrame,
      childConnectorFrame,
      childPart.getLocalTransform()
    )
  }
  
  private alignConnectors(
    targetFrame: Transform3D,
    childConnectorFrame: CoordinateFrame,
    currentChildTransform: Transform3D
  ): Transform3D {
    // Calculate the transform that moves childConnectorFrame to targetFrame
    // This involves:
    // 1. Transform child connector to world space
    // 2. Calculate delta transform
    // 3. Apply to child part
  }
}

// domain/services/ConnectorDetector.ts
export class ConnectorDetector {
  detectBallConnectors(
    geometry: PartGeometry,
    options: DetectionOptions
  ): BallConnector[] {
    // Curvature analysis for spherical regions
  }
  
  detectFaceConnectors(
    geometry: PartGeometry,
    options: DetectionOptions
  ): FaceConnector[] {
    // Planar region detection
  }
}
```

#### Domain Events

```typescript
// domain/events/DomainEvent.ts
export abstract class DomainEvent {
  constructor(
    public readonly aggregateId: string,
    public readonly occurredAt: Date = new Date()
  ) {}
}

export class PartAddedEvent extends DomainEvent {
  constructor(
    public readonly part: Part,
    public readonly source: 'file' | 'generation'
  ) {
    super(part.id.value)
  }
}

export class JointCreatedEvent extends DomainEvent {
  constructor(
    public readonly joint: Joint,
    public readonly affectedParts: [PartId, PartId]
  ) {
    super(joint.id.value)
  }
}
```

### 2. Application Layer

The application layer orchestrates the domain layer and provides the interface for the UI.

#### Commands (Actions)

```typescript
// application/commands/PartCommands.ts
export class AddPartCommand {
  constructor(
    private store: AssemblyStore,
    private stlParser: STLParser,
    private eventBus: EventBus
  ) {}
  
  async execute(file: File): Promise<Result<Part, AddPartError>> {
    // Parse STL
    const parseResult = await this.stlParser.parse(file)
    if (parseResult.isError()) {
      return Result.error(parseResult.error)
    }
    
    // Create part entity
    const part = new Part(
      PartId.generate(),
      parseResult.value,
      Transform3D.identity(),
      new Map(),
      { fileName: file.name, importedAt: new Date() }
    )
    
    // Update store
    this.store.addPart(part)
    
    // Emit event
    this.eventBus.emit(new PartAddedEvent(part, 'file'))
    
    return Result.ok(part)
  }
}

// application/commands/JointCommands.ts
export class CreateJointCommand {
  constructor(
    private store: AssemblyStore,
    private jointSolver: JointSolver,
    private propagator: TransformPropagator,
    private eventBus: EventBus
  ) {}
  
  execute(connectorPair: ConnectorPair): Result<Joint, CreateJointError> {
    // Validate connectors can connect
    // Create joint
    // Solve joint
    // Propagate transforms
    // Update store
    // Emit events
  }
}
```

#### Queries (Selectors)

```typescript
// application/queries/PartQueries.ts
export class PartQueries {
  constructor(private store: AssemblyStore) {}
  
  getVisibleParts(): Part[] {
    return this.store.parts
      .filter(part => this.store.visibility.get(part.id))
      .toArray()
  }
  
  getConnectedParts(partId: PartId): Part[] {
    // Use joint graph to find connected components
  }
  
  getPartBoundingBox(partId: PartId): BoundingBox | null {
    const part = this.store.parts.get(partId)
    return part?.getBoundingBox() ?? null
  }
}

// application/queries/JointQueries.ts
export class JointQueries {
  constructor(private store: AssemblyStore) {}
  
  getJointsForPart(partId: PartId): Joint[] {
    return this.store.joints
      .filter(joint => {
        const [p1, p2] = joint.getAffectedParts()
        return p1.equals(partId) || p2.equals(partId)
      })
      .toArray()
  }
  
  canCreateJoint(c1: ConnectorId, c2: ConnectorId): boolean {
    // Check if connectors are compatible and not already joined
  }
}
```

#### Store

```typescript
// application/store/AssemblyStore.ts
export class AssemblyStore {
  // State
  parts = new Map<PartId, Part>()
  joints = new Map<JointId, Joint>()
  visibility = new Map<PartId, boolean>()
  selection = {
    partId: null as PartId | null,
    connectorId: null as ConnectorId | null,
    jointId: null as JointId | null
  }
  
  // Computed
  get visibleParts() {
    return Array.from(this.parts.values())
      .filter(part => this.visibility.get(part.id) ?? true)
  }
  
  get selectedPart() {
    return this.selection.partId 
      ? this.parts.get(this.selection.partId) 
      : null
  }
  
  // Actions
  addPart(part: Part) {
    this.parts.set(part.id, part)
    this.visibility.set(part.id, true)
  }
  
  updatePart(partId: PartId, updater: (part: Part) => Part) {
    const part = this.parts.get(partId)
    if (part) {
      this.parts.set(partId, updater(part))
    }
  }
  
  // ... more actions
}

// Using Zustand
export const useAssemblyStore = create<AssemblyStore>()(
  immer((set, get) => ({
    // Implementation
  }))
)
```

### 3. Infrastructure Layer

#### Persistence

```typescript
// infrastructure/persistence/IndexedDBRepository.ts
export class IndexedDBRepository implements ProjectRepository {
  async save(project: Project): Promise<void> {
    const serialized = this.serializer.serialize(project)
    await this.db.projects.put(serialized)
  }
  
  async load(projectId: ProjectId): Promise<Project | null> {
    const data = await this.db.projects.get(projectId.value)
    return data ? this.serializer.deserialize(data) : null
  }
}

// infrastructure/persistence/ProjectSerializer.ts
export class ProjectSerializer {
  serialize(project: Project): SerializedProject {
    return {
      version: CURRENT_VERSION,
      id: project.id.value,
      parts: Array.from(project.parts.values()).map(this.serializePart),
      joints: Array.from(project.joints.values()).map(this.serializeJoint),
      metadata: project.metadata
    }
  }
  
  deserialize(data: SerializedProject): Project {
    // Handle version migrations
    const migrated = this.migrate(data)
    // Reconstruct domain objects
  }
}
```

#### Geometry Engine

```typescript
// infrastructure/geometry/STLParser.ts
export class STLParser {
  async parse(file: File): Promise<Result<PartGeometry, ParseError>> {
    const buffer = await file.arrayBuffer()
    
    if (this.isBinary(buffer)) {
      return this.parseBinary(buffer)
    } else {
      return this.parseASCII(buffer)
    }
  }
  
  private parseBinary(buffer: ArrayBuffer): Result<PartGeometry, ParseError> {
    // Efficient binary parsing
  }
}

// infrastructure/geometry/GeometryProcessor.ts
export class GeometryProcessor {
  // Future WASM integration point
  async dilate(
    geometry: PartGeometry,
    amount: number
  ): Promise<PartGeometry> {
    if (this.wasmModule) {
      return this.wasmModule.dilate(geometry, amount)
    }
    // Fallback JS implementation
  }
  
  async booleanUnion(
    geometries: PartGeometry[]
  ): Promise<PartGeometry> {
    if (this.wasmModule) {
      return this.wasmModule.union(geometries)
    }
    // Fallback or throw
  }
}
```

#### Rendering

```typescript
// infrastructure/rendering/ThreeJSRenderer.ts
export class ThreeJSRenderer implements Renderer {
  private scene: THREE.Scene
  private renderer: THREE.WebGLRenderer
  private objectPool: ObjectPool<THREE.Mesh>
  private renderScheduled = false
  
  scheduleRender() {
    if (!this.renderScheduled) {
      this.renderScheduled = true
      requestAnimationFrame(() => {
        this.render()
        this.renderScheduled = false
      })
    }
  }
  
  addPart(part: Part) {
    const mesh = this.objectPool.acquire()
    this.updateMeshFromPart(mesh, part)
    this.scene.add(mesh)
    this.scheduleRender()
  }
  
  updatePart(partId: PartId, transform: Transform3D) {
    const mesh = this.meshMap.get(partId)
    if (mesh) {
      this.applyTransform(mesh, transform)
      this.scheduleRender()
    }
  }
}
```

### 4. Presentation Layer

Using SolidJS for reactive UI with minimal boilerplate.

#### Main App

```typescript
// presentation/App.tsx
export function App() {
  const store = useAssemblyStore()
  const commands = useCommands()
  
  return (
    <div class="app">
      <Header />
      <div class="workspace">
        <Sidebar>
          <PartsPanel parts={store.visibleParts} />
          <JointsPanel joints={store.joints} />
        </Sidebar>
        <Viewport3D />
        <Inspector selection={store.selection} />
      </div>
      <StatusBar />
    </div>
  )
}
```

#### Viewport Component

```typescript
// presentation/components/Viewport3D.tsx
export function Viewport3D() {
  const store = useAssemblyStore()
  const renderer = useRenderer()
  let canvas: HTMLCanvasElement
  
  onMount(() => {
    renderer.initialize(canvas)
    
    // React to store changes
    createEffect(() => {
      const parts = store.parts
      renderer.syncParts(parts)
    })
  })
  
  const handleClick = (event: MouseEvent) => {
    const hit = renderer.raycast(event.clientX, event.clientY)
    if (hit) {
      store.selectPart(hit.partId)
    }
  }
  
  return (
    <canvas
      ref={canvas!}
      class="viewport"
      onClick={handleClick}
    />
  )
}
```

## Testing Strategy

### 1. Unit Tests

Test pure domain logic in isolation:

```typescript
// tests/domain/entities/Part.test.ts
describe('Part Entity', () => {
  it('should add connector maintaining immutability', () => {
    const part = new Part(/* ... */)
    const connector = new BallConnector(/* ... */)
    
    const updatedPart = part.addConnector(connector)
    
    expect(updatedPart).not.toBe(part)
    expect(updatedPart.getConnector(connector.id)).toBe(connector)
    expect(part.getConnector(connector.id)).toBeUndefined()
  })
})

// tests/domain/services/JointSolver.test.ts
describe('JointSolver', () => {
  it('should solve ball-socket joint correctly', () => {
    const solver = new JointSolver()
    const joint = new BallSocketJoint(/* ... */)
    
    const transform = solver.solve(joint, fixedPart, movingPart)
    
    // Verify the moving part's ball aligns with fixed part's socket
  })
})
```

### 2. Integration Tests

Test interactions between layers:

```typescript
// tests/application/commands/CreateJoint.test.ts
describe('CreateJointCommand', () => {
  it('should create joint and propagate transforms', async () => {
    const { store, commands } = createTestContext()
    
    // Setup parts with connectors
    await commands.addPart(part1)
    await commands.addPart(part2)
    
    // Create joint
    const result = await commands.createJoint({
      connector1: ballConnector.id,
      connector2: socketConnector.id
    })
    
    expect(result.isOk()).toBe(true)
    expect(store.joints.size).toBe(1)
    expect(store.parts.get(part2.id).transform).not.toEqual(part2.transform)
  })
})
```

### 3. E2E Tests

```typescript
// tests/e2e/assembly-workflow.test.ts
test('complete assembly workflow', async ({ page }) => {
  await page.goto('/')
  
  // Import STL files
  await page.setInputFiles('input[type=file]', [
    'tests/fixtures/part1.stl',
    'tests/fixtures/part2.stl'
  ])
  
  // Create connectors
  await page.click('[data-testid=part-1]')
  await page.click('[data-testid=add-ball-connector]')
  await page.click('canvas', { position: { x: 100, y: 100 } })
  
  // Create joint
  await page.click('[data-testid=connector-1]')
  await page.click('[data-testid=connector-2]')
  await page.click('[data-testid=create-joint]')
  
  // Verify assembly
  expect(await page.screenshot()).toMatchSnapshot('assembled.png')
})
```

## Transform Hierarchy System

### Overview

The transform system uses a parent-child hierarchy where:
- Each part stores its transform **relative to its parent**
- Joints define the parent-child relationships
- World transforms are computed by composing transforms up the hierarchy
- Joint transforms are applied in a joint-specific coordinate system

### Key Concepts

#### 1. Local vs World Transforms

```typescript
// Example hierarchy:
// PartA (root) → Joint1 → PartB → Joint2 → PartC

// Each part stores only its local transform:
partA.localTransform = Transform3D.identity()  // Root at origin
partB.localTransform = Transform3D(pos: [10,0,0], rot: [0,0,0])  // 10 units from parent
partC.localTransform = Transform3D(pos: [5,0,0], rot: [0,0,45])   // 5 units, 45° rotation

// World transforms are computed:
partA.worldTransform = partA.localTransform  // Identity
partB.worldTransform = partA.worldTransform * partB.localTransform  // [10,0,0]
partC.worldTransform = partB.worldTransform * partC.localTransform  // [14.14,3.54,0] with rotation
```

**Why Local Transforms?**
- **Stability**: When adjusting a joint, only that joint's transform changes
- **Intuitive**: Joint parameters directly control the relationship between parts
- **Efficient**: Moving a parent automatically moves all children
- **Reversible**: Can always reconstruct the exact joint configuration

#### 2. Joint Coordinate Systems

Each joint type defines its own coordinate system based on the parent connector:

**Ball-Socket Joint:**
- Origin: Ball/socket center
- Z-axis: From ball center through socket opening
- X/Y axes: Perpendicular plane for rotation

**Face-Face Joint:**
- Origin: Face centroid
- Z-axis: Face normal (perpendicular to surface)
- X-axis: Aligned with primary edge or feature
- Y-axis: Completes right-handed system

**Joint Transform Application:**
```typescript
// Joint transform is in joint coordinate space
jointTransform = {
  translation: [0, 0, 5],  // 5 units along joint Z-axis
  rotation: [0, 0, 30]     // 30° rotation around joint Z-axis
}

// Applied as:
// 1. Transform to joint coordinate frame
// 2. Apply joint transform
// 3. Transform to child connector frame
// 4. Calculate required child part transform
```

#### 3. Transform Propagation

When a part moves, all descendants must update:

```typescript
// User drags PartB to new position
// System must:
1. Calculate PartB's new local transform relative to PartA
2. Update PartB's local transform
3. Recompute world transforms for PartC and all other descendants
4. Update renderer with new world positions

// Special case: Moving with joint selected
// When a joint is selected and user moves a part:
1. Only update the joint transform (not part's local transform)
2. This preserves other joint relationships
3. Child and descendants update based on new joint parameters
```

### Implementation Details

#### Transform Composition

```typescript
class Transform3D {
  compose(other: Transform3D): Transform3D {
    // Matrix multiplication: this * other
    const m1 = this.toMatrix4()
    const m2 = other.toMatrix4()
    const result = m1.multiply(m2)
    return Transform3D.fromMatrix4(result)
  }
  
  inverse(): Transform3D {
    // For SE(3) transforms: R^T * -t
    const invRot = this.rotation.conjugate()
    const invPos = invRot.apply(this.position.negate())
    return new Transform3D(invPos, invRot, this.scale.inverse())
  }
}
```

#### Maintaining Consistency

```typescript
class TransformConsistencyValidator {
  validate(
    parts: Map<PartId, Part>,
    joints: Map<JointId, Joint>
  ): ValidationResult {
    const errors: ValidationError[] = []
    
    // Check 1: Each child part has exactly one parent joint
    for (const part of parts.values()) {
      if (!part.isRoot()) {
        const parentJoints = Array.from(joints.values())
          .filter(j => j.getChildPartId().equals(part.id))
        
        if (parentJoints.length !== 1) {
          errors.push({
            type: 'MULTIPLE_PARENTS',
            partId: part.id,
            jointCount: parentJoints.length
          })
        }
      }
    }
    
    // Check 2: No cycles in hierarchy
    const visited = new Set<PartId>()
    const recursionStack = new Set<PartId>()
    
    for (const part of parts.values()) {
      if (this.hasCycle(part.id, visited, recursionStack, joints)) {
        errors.push({
          type: 'HIERARCHY_CYCLE',
          partId: part.id
        })
      }
    }
    
    // Check 3: Joint connectors belong to correct parts
    for (const joint of joints.values()) {
      const parentPart = parts.get(joint.getParentPartId())
      const childPart = parts.get(joint.getChildPartId())
      
      if (!parentPart?.getConnector(joint.parentConnectorId)) {
        errors.push({
          type: 'INVALID_PARENT_CONNECTOR',
          jointId: joint.id
        })
      }
      
      if (!childPart?.getConnector(joint.childConnectorId)) {
        errors.push({
          type: 'INVALID_CHILD_CONNECTOR',
          jointId: joint.id
        })
      }
    }
    
    return { valid: errors.length === 0, errors }
  }
}
```

### User Interaction Patterns

#### 1. Direct Part Manipulation
```typescript
// When user drags a part in viewport
handlePartDrag(partId: PartId, newWorldTransform: Transform3D) {
  const hierarchy = new TransformHierarchy(parts, joints)
  
  if (activeJoint && activeJoint.affectsPart(partId)) {
    // Update via joint transform
    const jointUpdate = calculateJointUpdate(
      activeJoint,
      partId,
      newWorldTransform,
      hierarchy
    )
    updateJoint(activeJoint.id, jointUpdate)
  } else {
    // Update part's local transform
    const updates = hierarchy.setWorldTransform(partId, newWorldTransform)
    applyTransformUpdates(updates)
  }
}
```

#### 2. Joint Parameter Adjustment
```typescript
// When user adjusts joint parameters in UI
handleJointParameterChange(
  jointId: JointId,
  parameter: 'translation' | 'rotation',
  value: Vector3
) {
  const joint = joints.get(jointId)
  const newJointTransform = joint.transform.update(parameter, value)
  
  // Update joint
  const updatedJoint = joint.updateJointTransform(newJointTransform)
  joints.set(jointId, updatedJoint)
  
  // Recompute all affected transforms
  const hierarchy = new TransformHierarchy(parts, joints)
  const childId = joint.getChildPartId()
  const updates = hierarchy.setWorldTransform(
    childId,
    hierarchy.getWorldTransform(childId)
  )
  
  applyTransformUpdates(updates)
}
```

### Complete Transform Example

Let's trace through a complete example of how transforms work:

```typescript
// Scenario: Connecting a wheel to an axle using ball-socket joint
// Axle has a ball connector, wheel has a socket connector

// Initial setup
const axle = new Part({
  id: PartId.of('axle'),
  localTransform: Transform3D.identity(),  // Root part at origin
  parentJointId: null,
  connectors: new Map([
    ['ball-1', new BallConnector({
      id: 'ball-1',
      partId: 'axle',
      sphere: { center: [50, 0, 0], radius: 10 }  // 50mm from axle origin
    })]
  ])
})

const wheel = new Part({
  id: PartId.of('wheel'),
  localTransform: Transform3D.translate([100, 0, 0]),  // Initially 100mm away
  parentJointId: null,  // Not connected yet
  connectors: new Map([
    ['socket-1', new SocketConnector({
      id: 'socket-1',
      partId: 'wheel',
      socket: { 
        center: [0, 0, 0],  // At wheel origin
        radius: 11,
        axis: [1, 0, 0]    // Socket opens along X axis
      }
    })]
  ])
})

// Create joint
const joint = new Joint({
  id: JointId.of('axle-wheel'),
  parentPartId: axle.id,
  childPartId: wheel.id,
  parentConnectorId: 'ball-1',
  childConnectorId: 'socket-1',
  jointTransform: new JointTransform({
    translation: [0, 0, 0],  // No offset initially
    rotation: Quaternion.identity()
  })
})

// Calculate where wheel needs to be
const hierarchy = new TransformHierarchy(parts, joints)

// Step 1: Get joint coordinate frame (at ball center)
const jointFrame = joint.getJointCoordinateFrame(parts)
// Origin: [50, 0, 0] (ball center in world space)
// Z-axis: [1, 0, 0] (along axle)
// X,Y axes: perpendicular for rotation

// Step 2: Apply joint transform (none initially)
const transformedFrame = jointFrame

// Step 3: Calculate child local transform
const childLocal = joint.calculateChildLocalTransform(parts, axle.worldTransform)
// This positions wheel so its socket aligns with the ball
// Result: wheel.localTransform = Transform3D { position: [50, 0, 0], rotation: identity }

// Now let's adjust the joint
joint.updateJointTransform(new JointTransform({
  translation: [0, 0, 5],    // 5mm along joint Z (away from axle)
  rotation: Quaternion.fromEuler(0, 0, 45)  // 45° rotation
}))

// The wheel's new local transform will be:
// - Positioned 5mm further out along the joint axis
// - Rotated 45° around that axis
// Result: wheel.localTransform = Transform3D { position: [55, 0, 0], rotation: [0, 0, 45] }
```

### Testing Transform Correctness

```typescript
describe('Transform Hierarchy', () => {
  it('should maintain parent-child relationships', () => {
    // Create hierarchy: A → B → C
    const partA = createPart({ transform: Transform3D.identity() })
    const partB = createPart({ transform: Transform3D.translate([10, 0, 0]) })
    const partC = createPart({ transform: Transform3D.translate([5, 0, 0]) })
    
    const joint1 = createJoint(partA, partB)
    const joint2 = createJoint(partB, partC)
    
    const hierarchy = new TransformHierarchy(
      new Map([[partA.id, partA], [partB.id, partB], [partC.id, partC]]),
      new Map([[joint1.id, joint1], [joint2.id, joint2]])
    )
    
    // Verify world positions
    expect(hierarchy.getWorldTransform(partA.id).position).toEqual([0, 0, 0])
    expect(hierarchy.getWorldTransform(partB.id).position).toEqual([10, 0, 0])
    expect(hierarchy.getWorldTransform(partC.id).position).toEqual([15, 0, 0])
    
    // Move partB
    const updates = hierarchy.setWorldTransform(
      partB.id,
      Transform3D.translate([10, 5, 0])
    )
    
    // Verify partC moved with partB
    expect(updates.get(partC.id)?.position).toEqual([15, 5, 0])
  })
  
  it('should handle joint transform updates correctly', () => {
    // Setup: axle with ball → joint → wheel with socket
    const { axle, wheel, joint } = createAxleWheelAssembly()
    const hierarchy = new TransformHierarchy(
      new Map([[axle.id, axle], [wheel.id, wheel]]),
      new Map([[joint.id, joint]])
    )
    
    // Update joint rotation
    const updatedJoint = joint.updateJointTransform(
      new JointTransform({
        translation: [0, 0, 0],
        rotation: Quaternion.fromEuler(0, 90, 0)  // 90° rotation
      })
    )
    
    // Calculate new wheel position
    const wheelTransform = hierarchy.getWorldTransform(wheel.id)
    
    // Wheel should have rotated 90° around the joint axis
    expect(wheelTransform.rotation.toEuler().y).toBeCloseTo(90)
  })
})
```

## Migration Strategy

1. **Phase 1**: Set up new project structure and build system
2. **Phase 2**: Implement domain layer with comprehensive tests
3. **Phase 3**: Build infrastructure layer (parsers, persistence)
4. **Phase 4**: Implement application layer (commands, queries, store)
5. **Phase 5**: Create new UI components
6. **Phase 6**: Migration of existing data

## Performance Optimizations

1. **Render on demand** - Only render when state changes
2. **Object pooling** - Reuse Three.js objects
3. **Web Workers** - Offload geometry processing
4. **Efficient state updates** - Fine-grained reactivity
5. **Lazy loading** - Load features on demand
6. **IndexedDB caching** - Cache parsed geometry

## Security Considerations

1. **Input validation** - Validate all STL files
2. **Size limits** - Prevent DoS via large files
3. **CSP headers** - Prevent XSS
4. **Sanitization** - Clean all user-provided labels

## Future Extensibility

The architecture supports future additions:

1. **Geometry operations** - WASM module integration points
2. **New connector types** - Extend Connector base class
3. **New joint types** - Add strategies to JointSolver
4. **Export formats** - Add exporters to infrastructure
5. **Batch operations** - Command composition
6. **Undo/Redo** - Event sourcing ready

## Conclusion

This architecture provides:
- **Maintainability** through clear separation of concerns
- **Testability** with pure domain logic and dependency injection
- **Performance** via efficient rendering and state management
- **Type Safety** with TypeScript throughout
- **Extensibility** for future geometry operations

The event-driven, domain-centric design ensures the codebase remains manageable as features are added, while the comprehensive testing strategy enables confident AI-assisted development.