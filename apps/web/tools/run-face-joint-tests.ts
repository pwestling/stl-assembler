import * as THREE from "three";
import { applyJointToParts } from "../src/services/jointCalculations";
import type {
  FaceConnector,
  Joint,
  Part,
} from "../src/parts";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function computeWorldPlane(
  part: Part,
  connector: FaceConnector,
): { point: THREE.Vector3; normal: THREE.Vector3 } {
  const euler = new THREE.Euler(
    degreesToRadians(part.rotation.x),
    degreesToRadians(part.rotation.y),
    degreesToRadians(part.rotation.z),
    "XYZ",
  );

  const position = new THREE.Vector3(
    part.position.x,
    part.position.y,
    part.position.z,
  );

  const pointLocal = new THREE.Vector3(
    connector.plane.point.x,
    connector.plane.point.y,
    connector.plane.point.z,
  );
  const normalLocal = new THREE.Vector3(
    connector.plane.normal.x,
    connector.plane.normal.y,
    connector.plane.normal.z,
  );

  const pointWorld = pointLocal.clone().applyEuler(euler).add(position);
  const normalWorld = normalLocal.clone().applyEuler(euler).normalize();

  return { point: pointWorld, normal: normalWorld };
}

function run() {
  const geometry = new THREE.BufferGeometry();

  const baseFaceA: FaceConnector = {
    id: "face-a",
    partId: "part-a",
    type: "face",
    label: "Face A",
    plane: {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    boundarySamples: [
      { x: -1, y: -1, z: 0 },
      { x: 1, y: -1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: -1, y: 1, z: 0 },
    ],
  };

  const baseFaceB: FaceConnector = {
    id: "face-b",
    partId: "part-b",
    type: "face",
    label: "Face B",
    plane: {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    boundarySamples: [
      { x: -1, y: -1, z: 0 },
      { x: 1, y: -1, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: -1, y: 1, z: 0 },
    ],
  };

  function runSingleTest(
    label: string,
    partARotation: { x: number; y: number; z: number },
  ) {
    const faceA: FaceConnector = { ...baseFaceA };
    const faceB: FaceConnector = { ...baseFaceB };

    const partA: Part = {
      id: "part-a",
      name: "Part A",
      geometry,
      triangleCount: 0,
      position: { x: 0, y: 0, z: 0 },
      rotation: partARotation,
      connectors: [faceA],
    };

    const partB: Part = {
      id: "part-b",
      name: "Part B",
      geometry,
      triangleCount: 0,
      position: { x: 0, y: 0, z: 5 },
      rotation: { x: 0, y: 0, z: 0 },
      connectors: [faceB],
    };

    const joint: Joint = {
      id: "joint-1",
      type: "face-face",
      faceAConnectorId: "face-a",
      faceBConnectorId: "face-b",
      offset: 0,
      slideX: 0,
      slideY: 0,
      twistDeg: 0,
    };

    const snappedParts = applyJointToParts([partA, partB], joint);

    const snappedA = snappedParts.find((part) => part.id === "part-a");
    const snappedB = snappedParts.find((part) => part.id === "part-b");

    if (!snappedA || !snappedB) {
      throw new Error(
        `[${label}] Failed to locate parts after applying face joint.`,
      );
    }

    if (!snappedA.connectors || !snappedB.connectors) {
      throw new Error(
        `[${label}] Parts are missing connectors after snapping.`,
      );
    }

    const snappedFaceA = snappedA
      .connectors!.find(
        (connector) =>
          connector.type === "face" && connector.id === "face-a",
      ) as FaceConnector | undefined;
    const snappedFaceB = snappedB
      .connectors!.find(
        (connector) =>
          connector.type === "face" && connector.id === "face-b",
      ) as FaceConnector | undefined;

    if (!snappedFaceA || !snappedFaceB) {
      throw new Error(
        `[${label}] Failed to locate face connectors after snapping.`,
      );
    }

    const planeAWorld = computeWorldPlane(snappedA, snappedFaceA);
    const planeBWorld = computeWorldPlane(snappedB, snappedFaceB);

    // eslint-disable-next-line no-console
    console.log(`[${label}] plane A normal:`, planeAWorld.normal);
    // eslint-disable-next-line no-console
    console.log(`[${label}] plane B normal:`, planeBWorld.normal);

    const normalDot = planeAWorld.normal.dot(planeBWorld.normal);
    const alignment = Math.abs(normalDot);
    const maxNormalError = 1e-4;

    if (
      !Number.isFinite(alignment) ||
      Math.abs(alignment - 1) > maxNormalError
    ) {
      throw new Error(
        `[${label}] Face normals not aligned after snapping: |dot|=${alignment} (expected 1)`,
      );
    }

    const distance = planeAWorld.point.distanceTo(planeBWorld.point);
    const maxDistanceError = 1e-4;

    if (!Number.isFinite(distance) || distance > maxDistanceError) {
      throw new Error(
        `[${label}] Face planes are not coincident after snapping: distance=${distance} (max ${maxDistanceError})`,
      );
    }

    // eslint-disable-next-line no-console
    console.log(`[${label}] Face joint test passed.`);
  }

  // Baseline: no rotation on reference part.
  runSingleTest("baseline-no-rotation", { x: 0, y: 0, z: 0 });

  // Rotated reference part: ensure we still snap correctly.
  runSingleTest("rotated-reference-part", { x: 0, y: 30, z: 0 });
}

run();
