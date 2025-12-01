import * as THREE from "three";
import type { Part, Joint, Connector, BallSocketJoint } from "../parts";
import { isBallSocketJoint } from "../parts";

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
  // Currently only handle ball-socket joints
  if (isBallSocketJoint(joint)) {
    return applyBallSocketJoint(parts, joint);
  }
  
  // Face-face joints will be implemented in a future commit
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