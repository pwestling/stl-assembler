import * as THREE from "three";
import type {
  BallSocketJoint,
  Connector,
  FaceFaceJoint,
  Joint,
  Part,
} from "../parts";
import { computeFaceBasisFromNormal } from "../geometry/fitFacePlane";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/**
 * Applies a joint transformation to the parts array.
 *
 * @param parts Array of all parts in the scene.
 * @param joint The joint defining which connectors to align.
 * @returns Updated array of parts with the appropriate part repositioned.
 */
export function applyJointToParts(parts: Part[], joint: Joint): Part[] {
  if (joint.type === "ball-socket") {
    return applyBallSocketJoint(parts, joint);
  }
  if (joint.type === "face-face") {
    return applyFaceFaceJoint(parts, joint);
  }
  return parts;
}

function applyBallSocketJoint(
  parts: Part[],
  joint: BallSocketJoint,
): Part[] {
  const ballSocketJoint = joint;
  const nextParts = [...parts];

  let ballConnector: Connector | null = null;
  let socketConnector: Connector | null = null;
  let ballPart: Part | null = null;
  let socketPart: Part | null = null;

  // Find the ball and socket connectors and their parent parts
  for (const part of parts) {
    if (!part.connectors || part.connectors.length === 0) {
      continue;
    }
    for (const connector of part.connectors) {
      if (
        connector.id === ballSocketJoint.ballConnectorId &&
        connector.type === "ball"
      ) {
        ballConnector = connector;
        ballPart = part;
      } else if (
        connector.id === ballSocketJoint.socketConnectorId &&
        connector.type === "socket"
      ) {
        socketConnector = connector;
        socketPart = part;
      }
    }
  }

  if (!ballConnector || !socketConnector || !ballPart || !socketPart) {
    return parts;
  }

  // Get current transforms
  const ballPosition = ballPart.position;
  const ballRotation = ballPart.rotation;
  const socketPosition = socketPart.position;
  const socketRotation = socketPart.rotation;

  // Convert rotations to Euler angles
  const ballEuler = new THREE.Euler(
    degreesToRadians(ballRotation.x),
    degreesToRadians(ballRotation.y),
    degreesToRadians(ballRotation.z),
    "XYZ",
  );

  const socketEuler = new THREE.Euler(
    degreesToRadians(socketRotation.x),
    degreesToRadians(socketRotation.y),
    degreesToRadians(socketRotation.z),
    "XYZ",
  );

  // Get socket connector geometry in local space
  const socketCenterLocal = new THREE.Vector3(
    socketConnector.socket.center.x,
    socketConnector.socket.center.y,
    socketConnector.socket.center.z,
  );
  const socketAxisLocal = new THREE.Vector3(
    socketConnector.socket.axis.x,
    socketConnector.socket.axis.y,
    socketConnector.socket.axis.z,
  );

  const socketPositionVec = new THREE.Vector3(
    socketPosition.x,
    socketPosition.y,
    socketPosition.z,
  );

  // Transform socket geometry to world space
  const socketCenterWorld = socketCenterLocal
    .clone()
    .applyEuler(socketEuler)
    .add(socketPositionVec);

  const socketAxisWorld = socketAxisLocal
    .clone()
    .applyEuler(socketEuler)
    .normalize();

  // Check for invalid axis
  if (!Number.isFinite(socketAxisWorld.x)) {
    return parts;
  }

  // Get ball connector center in local space
  const ballCenterLocal = new THREE.Vector3(
    ballConnector.sphere.center.x,
    ballConnector.sphere.center.y,
    ballConnector.sphere.center.z,
  );

  // Apply ball part's rotation to get rotated ball center
  const ballCenterRotated = ballCenterLocal
    .clone()
    .applyEuler(ballEuler);

  // Calculate target position for ball center with offset along socket axis
  const targetCenterWorld = socketCenterWorld
    .clone()
    .add(socketAxisWorld.clone().multiplyScalar(ballSocketJoint.offset));

  // Calculate new position for ball part
  const newBallPosition = targetCenterWorld.sub(ballCenterRotated);

  // Update the ball part's position in the parts array
  return nextParts.map((part) => {
    if (part.id !== ballPart?.id) {
      return part;
    }
    return {
      ...part,
      position: {
        x: newBallPosition.x,
        y: newBallPosition.y,
        z: newBallPosition.z,
      },
    };
  });
}

function applyFaceFaceJoint(
  parts: Part[],
  joint: FaceFaceJoint,
): Part[] {
  const nextParts = [...parts];

  let faceA: Connector | null = null;
  let faceB: Connector | null = null;
  let partA: Part | null = null;
  let partB: Part | null = null;

  for (const part of parts) {
    if (!part.connectors || part.connectors.length === 0) {
      continue;
    }
    for (const connector of part.connectors) {
      if (connector.type !== "face") {
        continue;
      }
      if (connector.id === joint.faceAConnectorId) {
        faceA = connector;
        partA = part;
      } else if (connector.id === joint.faceBConnectorId) {
        faceB = connector;
        partB = part;
      }
    }
  }

  if (!faceA || !faceB || !partA || !partB) {
    return parts;
  }

  const partARotation = partA.rotation;
  const partAPosition = partA.position;

  const eulerA = new THREE.Euler(
    degreesToRadians(partARotation.x),
    degreesToRadians(partARotation.y),
    degreesToRadians(partARotation.z),
    "XYZ",
  );

  const positionAVec = new THREE.Vector3(
    partAPosition.x,
    partAPosition.y,
    partAPosition.z,
  );

  const normalALocal = new THREE.Vector3(
    faceA.plane.normal.x,
    faceA.plane.normal.y,
    faceA.plane.normal.z,
  );
  const pointALocal = new THREE.Vector3(
    faceA.plane.point.x,
    faceA.plane.point.y,
    faceA.plane.point.z,
  );

  const normalAWorld = normalALocal
    .clone()
    .applyEuler(eulerA)
    .normalize();
  const pointAWorld = pointALocal
    .clone()
    .applyEuler(eulerA)
    .add(positionAVec);

  if (!Number.isFinite(normalAWorld.x)) {
    return parts;
  }

  const basisA = computeFaceBasisFromNormal({
    x: normalAWorld.x,
    y: normalAWorld.y,
    z: normalAWorld.z,
  });
  if (!basisA) {
    return parts;
  }

  const targetNormalWorld = new THREE.Vector3(
    -basisA.normal.x,
    -basisA.normal.y,
    -basisA.normal.z,
  );

  const tangentBase = new THREE.Vector3(
    basisA.tangent.x,
    basisA.tangent.y,
    basisA.tangent.z,
  );
  const bitangentBase = new THREE.Vector3(
    basisA.bitangent.x,
    basisA.bitangent.y,
    basisA.bitangent.z,
  );

  const twistRadians = degreesToRadians(joint.twistDeg);
  const twistQuat = new THREE.Quaternion().setFromAxisAngle(
    targetNormalWorld.clone().normalize(),
    twistRadians,
  );

  const tangentTarget = tangentBase.clone().applyQuaternion(twistQuat);
  const bitangentTarget = bitangentBase
    .clone()
    .applyQuaternion(twistQuat);

  const targetBasisMatrix = new THREE.Matrix4().makeBasis(
    tangentTarget,
    bitangentTarget,
    targetNormalWorld,
  );

  const basisBLocal = computeFaceBasisFromNormal(faceB.plane.normal);
  if (!basisBLocal) {
    return parts;
  }

  const tangentLocalB = new THREE.Vector3(
    basisBLocal.tangent.x,
    basisBLocal.tangent.y,
    basisBLocal.tangent.z,
  );
  const bitangentLocalB = new THREE.Vector3(
    basisBLocal.bitangent.x,
    basisBLocal.bitangent.y,
    basisBLocal.bitangent.z,
  );
  const normalLocalB = new THREE.Vector3(
    basisBLocal.normal.x,
    basisBLocal.normal.y,
    basisBLocal.normal.z,
  );

  const localBasisMatrixB = new THREE.Matrix4().makeBasis(
    tangentLocalB,
    bitangentLocalB,
    normalLocalB,
  );
  const localBasisMatrixBInv = localBasisMatrixB.clone().invert();

  const rotationMatrix = targetBasisMatrix
    .clone()
    .multiply(localBasisMatrixBInv);

  const rotationQuat = new THREE.Quaternion().setFromRotationMatrix(
    rotationMatrix,
  );

  const pointBLocal = new THREE.Vector3(
    faceB.plane.point.x,
    faceB.plane.point.y,
    faceB.plane.point.z,
  );

  const pointBWorldAfterRotation = pointBLocal
    .clone()
    .applyQuaternion(rotationQuat);

  const offsetAlongNormal = joint.offset;
  const slideX = joint.slideX;
  const slideY = joint.slideY;

  const targetAnchorWorld = pointAWorld
    .clone()
    .add(
      targetNormalWorld.clone().multiplyScalar(offsetAlongNormal),
    )
    .add(tangentBase.clone().multiplyScalar(slideX))
    .add(bitangentBase.clone().multiplyScalar(slideY));

  const newPositionVec = targetAnchorWorld.sub(pointBWorldAfterRotation);

  const eulerBNew = new THREE.Euler().setFromQuaternion(
    rotationQuat,
    "XYZ",
  );

  const newRotation = {
    x: radiansToDegrees(eulerBNew.x),
    y: radiansToDegrees(eulerBNew.y),
    z: radiansToDegrees(eulerBNew.z),
  };

  return nextParts.map((part) =>
    part.id !== partB.id
      ? part
      : {
          ...part,
          position: {
            x: newPositionVec.x,
            y: newPositionVec.y,
            z: newPositionVec.z,
          },
          rotation: newRotation,
        },
  );
}
