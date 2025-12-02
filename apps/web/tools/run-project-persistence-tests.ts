import { parseStl } from "../src/stlLoader";
import type {
  BallSocketJoint,
  ConnectorSphere,
  Joint,
  Part,
} from "../src/parts";
import {
  deserializeProject,
  serializeProject,
  type ProjectSaveContext,
  type ProjectState,
} from "../src/projectPersistence";

function createBinaryTestStl(): ArrayBuffer {
  // Minimal binary STL with a single triangle.
  const buffer = new ArrayBuffer(84 + 50);
  const view = new DataView(buffer);

  // Header (80 bytes) left as zeros.
  // Triangle count = 1
  view.setUint32(80, 1, true);

  let offset = 84;

  // Normal (3 float32) – set to (0, 0, 1)
  view.setFloat32(offset, 0, true);
  view.setFloat32(offset + 4, 0, true);
  view.setFloat32(offset + 8, 1, true);
  offset += 12;

  // Three vertices forming a right triangle in the XY plane.
  const vertices: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ];

  for (const [x, y, z] of vertices) {
    view.setFloat32(offset, x, true);
    view.setFloat32(offset + 4, y, true);
    view.setFloat32(offset + 8, z, true);
    offset += 12;
  }

  // Attribute byte count (uint16)
  view.setUint16(offset, 0, true);

  return buffer;
}

function run() {
  const stlBuffer = createBinaryTestStl();
  const loaded = parseStl(stlBuffer);

  if (loaded.triangleCount !== 1) {
    throw new Error(
      `Expected 1 triangle from test STL, got ${loaded.triangleCount}`,
    );
  }

  const connectorSphere: ConnectorSphere = {
    center: { x: 0.5, y: 0.5, z: 0 },
    radius: 0.25,
  };

  const part: Part = {
    id: "part-1",
    name: "Test Part",
    geometry: loaded.geometry,
    triangleCount: loaded.triangleCount,
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 10, y: 20, z: 30 },
    connectors: [
      {
        id: "connector-1",
        partId: "part-1",
        type: "ball",
        label: "Ball 1",
        sphere: connectorSphere,
      },
    ],
  };

  const joint: BallSocketJoint = {
    id: "joint-1",
    type: "ball-socket",
    ballConnectorId: "connector-1",
    socketConnectorId: "socket-1",
    offset: 1.5,
    twistDeg: 15,
  };

  const state: ProjectState = {
    parts: [part],
    joints: [joint],
    selectedPartId: part.id,
    selectedConnectorId: "connector-1",
    activeJointId: joint.id,
  };

  const partStlBuffers = new Map<string, ArrayBuffer>([
    [part.id, stlBuffer],
  ]);

  const saveContext: ProjectSaveContext = {
    state,
    partStlBuffers,
  };

  const snapshot = serializeProject(saveContext);

  if (snapshot.parts.length !== 1) {
    throw new Error(
      `Expected 1 part in snapshot, got ${snapshot.parts.length}`,
    );
  }

  if (snapshot.joints.length !== 1) {
    throw new Error(
      `Expected 1 joint in snapshot, got ${snapshot.joints.length}`,
    );
  }

  const snapshotPart = snapshot.parts[0];

  if (!snapshotPart.stlBlobKey.startsWith("stl-")) {
    throw new Error(
      `Expected stlBlobKey to start with "stl-", got ${snapshotPart.stlBlobKey}`,
    );
  }

  const stlBuffersByKey = new Map<string, ArrayBuffer>([
    [snapshotPart.stlBlobKey, stlBuffer],
  ]);

  const loadedProject = deserializeProject(snapshot, stlBuffersByKey);

  if (loadedProject.parts.length !== 1) {
    throw new Error(
      `Expected 1 part after deserialization, got ${loadedProject.parts.length}`,
    );
  }

  const loadedPart = loadedProject.parts[0];

  if (loadedPart.id !== part.id || loadedPart.name !== part.name) {
    throw new Error("Part identity was not preserved during round-trip.");
  }

  if (
    loadedPart.position.x !== part.position.x ||
    loadedPart.position.y !== part.position.y ||
    loadedPart.position.z !== part.position.z
  ) {
    throw new Error("Part position was not preserved during round-trip.");
  }

  if (
    loadedPart.rotation.x !== part.rotation.x ||
    loadedPart.rotation.y !== part.rotation.y ||
    loadedPart.rotation.z !== part.rotation.z
  ) {
    throw new Error("Part rotation was not preserved during round-trip.");
  }

  if (!loadedPart.connectors || loadedPart.connectors.length !== 1) {
    throw new Error(
      "Expected 1 connector on loaded part after round-trip.",
    );
  }

  const loadedJoint = loadedProject.joints[0];

  if (loadedJoint.id !== joint.id || loadedJoint.offset !== joint.offset) {
    throw new Error("Joint data was not preserved during round-trip.");
  }

  if (loadedProject.selectedPartId !== state.selectedPartId) {
    throw new Error("Selected part ID was not preserved during round-trip.");
  }

  if (
    loadedProject.selectedConnectorId !== state.selectedConnectorId
  ) {
    throw new Error(
      "Selected connector ID was not preserved during round-trip.",
    );
  }

  if (loadedProject.activeJointId !== state.activeJointId) {
    throw new Error(
      "Active joint ID was not preserved during round-trip.",
    );
  }

  // eslint-disable-next-line no-console
  console.log("Project persistence tests passed.");
}

run();
