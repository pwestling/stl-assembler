import { parseStl } from "../src/stlLoader";
import type {
  ConnectorSphere,
  FaceConnector,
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
  const buffer = new ArrayBuffer(84 + 50);
  const view = new DataView(buffer);

  // Header (80 bytes) left as zeros.
  // Triangle count = 1
  view.setUint32(80, 1, true);

  let offset = 84;

  // Normal (0, 0, 1)
  view.setFloat32(offset, 0, true);
  view.setFloat32(offset + 4, 0, true);
  view.setFloat32(offset + 8, 1, true);
  offset += 12;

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

  const faceA: FaceConnector = {
    id: "face-a",
    partId: "part-1",
    type: "face",
    label: "Face A",
    plane: {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    boundarySamples: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ],
  };

  const faceB: FaceConnector = {
    id: "face-b",
    partId: "part-2",
    type: "face",
    label: "Face B",
    plane: {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    boundarySamples: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ],
  };

  const part1: Part = {
    id: "part-1",
    name: "Part 1",
    geometry: loaded.geometry,
    triangleCount: loaded.triangleCount,
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    connectors: [
      {
        id: "ball-1",
        partId: "part-1",
        type: "ball",
        label: "Ball 1",
        sphere: connectorSphere,
      },
      faceA,
    ],
  };

  const part2: Part = {
    id: "part-2",
    name: "Part 2",
    geometry: loaded.geometry,
    triangleCount: loaded.triangleCount,
    position: { x: 0, y: 0, z: 5 },
    rotation: { x: 0, y: 0, z: 0 },
    connectors: [
      {
        id: "socket-1",
        partId: "part-2",
        type: "socket",
        label: "Socket 1",
        socket: {
          center: { x: 0.5, y: 0.5, z: 0 },
          radius: connectorSphere.radius,
          axis: { x: 0, y: 0, z: 1 },
        },
      },
      faceB,
    ],
  };

  const faceJoint: Joint = {
    id: "joint-face",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offset: 1,
    slideX: 2,
    slideY: -3,
    twistDeg: 15,
  };

  const state: ProjectState = {
    parts: [part1, part2],
    joints: [faceJoint],
    selectedPartId: part1.id,
    selectedConnectorId: "face-a",
    activeJointId: faceJoint.id,
  };

  const partStlBuffers = new Map<string, ArrayBuffer>([
    [part1.id, stlBuffer],
    [part2.id, stlBuffer],
  ]);

  const saveContext: ProjectSaveContext = {
    state,
    partStlBuffers,
  };

  const snapshot = serializeProject(saveContext);

  if (snapshot.parts.length !== 2) {
    throw new Error(
      `Expected 2 parts in snapshot, got ${snapshot.parts.length}`,
    );
  }

  if (snapshot.joints.length !== 1) {
    throw new Error(
      `Expected 1 joint in snapshot, got ${snapshot.joints.length}`,
    );
  }

  const snapshotJoint = snapshot.joints[0] as any;
  if (snapshotJoint.type !== "face-face") {
    throw new Error(
      `Expected snapshot joint type "face-face", got ${snapshotJoint.type}`,
    );
  }

  const stlBuffersByKey = new Map<string, ArrayBuffer>();
  for (const snapshotPart of snapshot.parts) {
    stlBuffersByKey.set(snapshotPart.stlBlobKey, stlBuffer);
  }

  const loadedProject = deserializeProject(snapshot, stlBuffersByKey);

  if (loadedProject.joints.length !== 1) {
    throw new Error(
      `Expected 1 joint after deserialization, got ${loadedProject.joints.length}`,
    );
  }

  const loadedJoint = loadedProject.joints[0];
  if (loadedJoint.type !== "face-face") {
    throw new Error(
      `Expected loaded joint type "face-face", got ${loadedJoint.type}`,
    );
  }

  if (
    loadedJoint.offset !== faceJoint.offset ||
    loadedJoint.slideX !== faceJoint.slideX ||
    loadedJoint.slideY !== faceJoint.slideY ||
    loadedJoint.twistDeg !== faceJoint.twistDeg
  ) {
    throw new Error("Face joint parameters were not preserved.");
  }

  // eslint-disable-next-line no-console
  console.log("Face persistence tests passed.");
}

run();
