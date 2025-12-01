import * as THREE from "three";
import type { Part, Joint, Connector, BallSocketJoint, FaceFaceJoint } from "../parts";
import { isBallSocketJoint, isFaceFaceJoint, isFaceConnector } from "../parts";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Applies a joint transformation to align parts based on their connectors.
 * Returns a new array of parts with the movable part's position updated.
 * 
 * @param parts Array of all parts in the scene
 * @param joint The joint defining which connectors to align
 * @returns Updated array of parts with movable part repositioned
 */
export function applyJointToParts(parts: Part[], joint: Joint): Part[] {
  if (isBallSocketJoint(joint)) {
    return applyBallSocketJoint(parts, joint);
  } else if (isFaceFaceJoint(joint)) {
    return applyFaceFaceJoint(parts, joint);
  }
  
  return parts;
}

/**
 * Applies a ball-socket joint transformation to move the ball part to align with the socket.
 * Returns a new array of parts with the ball part's position updated.
 */
function applyBallSocketJoint(parts: Part[], joint: BallSocketJoint): Part[] {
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
      if (connector.id === joint.ballConnectorId && connector.type === "ball") {
        ballConnector = connector;
        ballPart = part;
      } else if (
        connector.id === joint.socketConnectorId &&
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
    .add(socketAxisWorld.clone().multiplyScalar(joint.offset));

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

/**
 * Applies a face-face joint transformation to align two planar faces.
 * Returns a new array of parts with the movable part's position and rotation updated.
 */
function applyFaceFaceJoint(parts: Part[], joint: FaceFaceJoint): Part[] {
  const nextParts = [...parts];

  let faceAConnector: Connector | null = null;
  let faceBConnector: Connector | null = null;
  let faceAPart: Part | null = null;
  let faceBPart: Part | null = null;

  // Find the face connectors and their parent parts
  for (const part of parts) {
    if (!part.connectors || part.connectors.length === 0) {
      continue;
    }
    for (const connector of part.connectors) {
      if (connector.id === joint.faceAConnectorId && isFaceConnector(connector)) {
        faceAConnector = connector;
        faceAPart = part;
      } else if (connector.id === joint.faceBConnectorId && isFaceConnector(connector)) {
        faceBConnector = connector;
        faceBPart = part;
      }
    }
  }

  if (!faceAConnector || !faceBConnector || !faceAPart || !faceBPart || 
      !isFaceConnector(faceAConnector) || !isFaceConnector(faceBConnector)) {
    return parts;
  }

  // Get current transforms
  const faceAPosition = faceAPart.position;
  const faceARotation = faceAPart.rotation;
  const faceBPosition = faceBPart.position;
  const faceBRotation = faceBPart.rotation;

  // Convert rotations to Euler angles
  const faceAEuler = new THREE.Euler(
    degreesToRadians(faceARotation.x),
    degreesToRadians(faceARotation.y),
    degreesToRadians(faceARotation.z),
    "XYZ",
  );

  const faceBEuler = new THREE.Euler(
    degreesToRadians(faceBRotation.x),
    degreesToRadians(faceBRotation.y),
    degreesToRadians(faceBRotation.z),
    "XYZ",
  );

  // Get face B geometry in world space (target)
  const faceBPointLocal = new THREE.Vector3(
    faceBConnector.face.point.x,
    faceBConnector.face.point.y,
    faceBConnector.face.point.z,
  );
  const faceBNormalLocal = new THREE.Vector3(
    faceBConnector.face.normal.x,
    faceBConnector.face.normal.y,
    faceBConnector.face.normal.z,
  );

  const faceBPositionVec = new THREE.Vector3(
    faceBPosition.x,
    faceBPosition.y,
    faceBPosition.z,
  );

  // Transform face B to world space
  const faceBPointWorld = faceBPointLocal
    .clone()
    .applyEuler(faceBEuler)
    .add(faceBPositionVec);

  const faceBNormalWorld = faceBNormalLocal
    .clone()
    .applyEuler(faceBEuler)
    .normalize();

  // Get face A geometry in local space
  const faceAPointLocal = new THREE.Vector3(
    faceAConnector.face.point.x,
    faceAConnector.face.point.y,
    faceAConnector.face.point.z,
  );
  const faceANormalLocal = new THREE.Vector3(
    faceAConnector.face.normal.x,
    faceAConnector.face.normal.y,
    faceAConnector.face.normal.z,
  );

  // Calculate the rotation needed to align face A normal with opposite of face B normal
  const targetNormal = faceBNormalWorld.clone().negate(); // Faces should point at each other
  const currentNormal = faceANormalLocal.clone().applyEuler(faceAEuler);
  
  // Calculate rotation quaternion
  const rotationQuat = new THREE.Quaternion();
  rotationQuat.setFromUnitVectors(currentNormal, targetNormal);
  
  // Apply twist around the normal
  const twistQuat = new THREE.Quaternion();
  twistQuat.setFromAxisAngle(targetNormal, degreesToRadians(joint.twistDeg));
  rotationQuat.multiply(twistQuat);
  
  // Convert to Euler angles
  const newRotationEuler = new THREE.Euler().setFromQuaternion(rotationQuat, "XYZ");
  
  // Apply rotation to face A point
  const faceAPointRotated = faceAPointLocal
    .clone()
    .applyQuaternion(rotationQuat);
  
  // Calculate slide offset in world space
  // Create orthogonal basis vectors on face B's plane
  // We use face B's actual normal (not the negated target normal)
  const faceBasis1 = new THREE.Vector3();
  const faceBasis2 = new THREE.Vector3();
  
  // Choose a reference up vector that's not parallel to face B normal
  const up = Math.abs(faceBNormalWorld.y) < 0.9 
    ? new THREE.Vector3(0, 1, 0)  // Use Y-up for most cases
    : new THREE.Vector3(0, 0, 1); // Use Z-up if normal is mostly vertical
  
  // faceBasis1 = right direction on face B
  faceBasis1.crossVectors(faceBNormalWorld, up).normalize();
  
  // If basis1 is zero (normal parallel to up), use a different approach
  if (faceBasis1.lengthSq() < 0.001) {
    const alt = Math.abs(faceBNormalWorld.x) < 0.9 
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 0, 1);
    faceBasis1.crossVectors(faceBNormalWorld, alt).normalize();
  }
  
  // faceBasis2 = up direction on face B
  faceBasis2.crossVectors(faceBasis1, faceBNormalWorld).normalize();
  
  const slideOffset = faceBasis1.clone().multiplyScalar(joint.slideX).add(faceBasis2.clone().multiplyScalar(joint.slideY));
  
  // Calculate target position with offset and slide
  const normalOffset = faceBNormalWorld.clone().multiplyScalar(joint.offsetNormal);
  const targetPosition = faceBPointWorld
    .clone()
    .add(normalOffset)
    .add(slideOffset)
    .sub(faceAPointRotated);

  // Update the face A part's transform
  return nextParts.map((part) => {
    if (part.id !== faceAPart?.id) {
      return part;
    }
    return {
      ...part,
      position: {
        x: targetPosition.x,
        y: targetPosition.y,
        z: targetPosition.z,
      },
      rotation: {
        x: newRotationEuler.x * 180 / Math.PI,
        y: newRotationEuler.y * 180 / Math.PI,
        z: newRotationEuler.z * 180 / Math.PI,
      },
    };
  });
}