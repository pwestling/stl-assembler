import * as THREE from "three";
import type {
  Joint,
  Part,
  PartTransformUpdate,
} from "../parts";
import { applyJointToParts } from "./jointCalculations";
import { applyPartTransform } from "./transformUtilities";
import {
  getConnectedPartIds,
  jointInvolvesPart,
} from "./partConnectivity";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function partTransformToMatrix(part: Part): THREE.Matrix4 {
  const positionVec = new THREE.Vector3(
    part.position.x,
    part.position.y,
    part.position.z,
  );

  const euler = new THREE.Euler(
    degreesToRadians(part.rotation.x),
    degreesToRadians(part.rotation.y),
    degreesToRadians(part.rotation.z),
    "XYZ",
  );

  const quat = new THREE.Quaternion().setFromEuler(euler);
  const scale = new THREE.Vector3(1, 1, 1);

  const matrix = new THREE.Matrix4();
  matrix.compose(positionVec, quat, scale);
  return matrix;
}

function applyDeltaToPart(
  part: Part,
  deltaMatrix: THREE.Matrix4,
): Part {
  const currentMatrix = partTransformToMatrix(part);
  const nextMatrix = new THREE.Matrix4().multiplyMatrices(
    deltaMatrix,
    currentMatrix,
  );

  const nextPosition = new THREE.Vector3();
  const nextQuat = new THREE.Quaternion();
  const nextScale = new THREE.Vector3();
  nextMatrix.decompose(nextPosition, nextQuat, nextScale);

  const nextEuler = new THREE.Euler().setFromQuaternion(
    nextQuat,
    "XYZ",
  );

  return {
    ...part,
    position: {
      x: nextPosition.x,
      y: nextPosition.y,
      z: nextPosition.z,
    },
    rotation: {
      x: radiansToDegrees(nextEuler.x),
      y: radiansToDegrees(nextEuler.y),
      z: radiansToDegrees(nextEuler.z),
    },
  };
}

interface PropagatedPartTransformArgs {
  parts: Part[];
  joints: Joint[];
  partId: string;
  update: PartTransformUpdate;
  selectedConnectorId: string | null;
  activeJointId: string | null;
}

export function applyPropagatedPartTransform(
  args: PropagatedPartTransformArgs,
): Part[] {
  const {
    parts,
    joints,
    partId,
    update,
    selectedConnectorId,
    activeJointId,
  } = args;

  const rootPart = parts.find((part) => part.id === partId);
  if (!rootPart) {
    return parts;
  }

  const updatedRoot = applyPartTransform(
    rootPart,
    update,
    selectedConnectorId,
  );

  if (!activeJointId) {
    return parts.map((part) =>
      part.id === partId ? updatedRoot : part,
    );
  }

  const activeJoint =
    joints.find((joint) => joint.id === activeJointId) ?? null;

  if (!activeJoint) {
    return parts.map((part) =>
      part.id === partId ? updatedRoot : part,
    );
  }

  if (!jointInvolvesPart(parts, activeJoint, partId)) {
    return parts.map((part) =>
      part.id === partId ? updatedRoot : part,
    );
  }

  const connectedIds = getConnectedPartIds(
    parts,
    joints,
    partId,
    activeJoint.id,
  );

  if (connectedIds.size <= 1) {
    return parts.map((part) =>
      part.id === partId ? updatedRoot : part,
    );
  }

  const prevRootMatrix = partTransformToMatrix(rootPart);
  const nextRootMatrix = partTransformToMatrix(updatedRoot);
  const deltaMatrix = new THREE.Matrix4().multiplyMatrices(
    nextRootMatrix,
    prevRootMatrix.clone().invert(),
  );

  return parts.map((part) => {
    if (!connectedIds.has(part.id)) {
      return part;
    }
    if (part.id === partId) {
      return updatedRoot;
    }
    return applyDeltaToPart(part, deltaMatrix);
  });
}

export function applyJointSnapWithPropagation(
  parts: Part[],
  joints: Joint[],
  joint: Joint,
): Part[] {
  const preSnapParts = parts;
  const snappedParts = applyJointToParts(preSnapParts, joint);

  let movingPartId: string | null = null;

  for (const before of preSnapParts) {
    const after = snappedParts.find((part) => part.id === before.id);
    if (!after) {
      continue;
    }

    const positionChanged =
      before.position.x !== after.position.x ||
      before.position.y !== after.position.y ||
      before.position.z !== after.position.z;
    const rotationChanged =
      before.rotation.x !== after.rotation.x ||
      before.rotation.y !== after.rotation.y ||
      before.rotation.z !== after.rotation.z;

    if (positionChanged || rotationChanged) {
      movingPartId = before.id;
      break;
    }
  }

  if (!movingPartId) {
    return snappedParts;
  }

  const connectedIds = getConnectedPartIds(
    preSnapParts,
    joints,
    movingPartId,
    joint.id,
  );

  if (connectedIds.size <= 1) {
    return snappedParts;
  }

  const prevRoot = preSnapParts.find(
    (part) => part.id === movingPartId,
  );
  const nextRoot = snappedParts.find(
    (part) => part.id === movingPartId,
  );

  if (!prevRoot || !nextRoot) {
    return snappedParts;
  }

  const prevRootMatrix = partTransformToMatrix(prevRoot);
  const nextRootMatrix = partTransformToMatrix(nextRoot);
  const deltaMatrix = new THREE.Matrix4().multiplyMatrices(
    nextRootMatrix,
    prevRootMatrix.clone().invert(),
  );

  return preSnapParts.map((part) => {
    if (!connectedIds.has(part.id)) {
      return part;
    }
    return applyDeltaToPart(part, deltaMatrix);
  });
}

