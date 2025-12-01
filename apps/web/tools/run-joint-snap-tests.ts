import * as THREE from "three";
import type { BallSocketJoint, Part } from "../src/parts";
import { fitSphereToPoints, type Vec3 } from "../src/geometry/fitSphere";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function applyJointToParts(
  parts: Part[],
  joint: BallSocketJoint,
): Part[] {
  const nextParts = [...parts];

  let ballConnectorPart: Part | null = null;
  let socketConnectorPart: Part | null = null;
  const ballConnectorId = joint.ballConnectorId;
  const socketConnectorId = joint.socketConnectorId;

  let ballConnectorSphere: { center: Vec3; radius: number } | null = null;
  let socketCenter: Vec3 | null = null;
  let socketAxis: Vec3 | null = null;

  for (const part of parts) {
    if (!part.connectors) continue;

    for (const connector of part.connectors) {
      if (connector.type === "ball" && connector.id === ballConnectorId) {
        ballConnectorPart = part;
        ballConnectorSphere = connector.sphere;
      }
      if (connector.type === "socket" && connector.id === socketConnectorId) {
        socketConnectorPart = part;
        socketCenter = connector.socket.center;
        socketAxis = connector.socket.axis;
      }
    }
  }

  if (
    !ballConnectorPart ||
    !socketConnectorPart ||
    !ballConnectorSphere ||
    !socketCenter ||
    !socketAxis
  ) {
    throw new Error("Failed to locate connectors for joint test.");
  }

  const ballRotation = ballConnectorPart.rotation;
  const socketRotation = socketConnectorPart.rotation;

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

  const socketCenterLocal = new THREE.Vector3(
    socketCenter.x,
    socketCenter.y,
    socketCenter.z,
  );
  const socketAxisLocal = new THREE.Vector3(
    socketAxis.x,
    socketAxis.y,
    socketAxis.z,
  );

  const socketPositionVec = new THREE.Vector3(
    socketConnectorPart.position.x,
    socketConnectorPart.position.y,
    socketConnectorPart.position.z,
  );

  const socketCenterWorld = socketCenterLocal
    .clone()
    .applyEuler(socketEuler)
    .add(socketPositionVec);

  const socketAxisWorld = socketAxisLocal
    .clone()
    .applyEuler(socketEuler)
    .normalize();

  const ballCenterLocal = new THREE.Vector3(
    ballConnectorSphere.center.x,
    ballConnectorSphere.center.y,
    ballConnectorSphere.center.z,
  );

  const ballCenterRotated = ballCenterLocal
    .clone()
    .applyEuler(ballEuler);

  const targetCenterWorld = socketCenterWorld
    .clone()
    .add(socketAxisWorld.clone().multiplyScalar(joint.offset));

  const newBallPosition = targetCenterWorld.sub(ballCenterRotated);

  return nextParts.map((part) => {
    if (part.id !== ballConnectorPart?.id) {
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

function createSyntheticPartsAndJoint() {
  const geometry = new THREE.BufferGeometry();

  const ballPart: Part = {
    id: "ball-part",
    name: "Ball Part",
    geometry,
    triangleCount: 0,
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    connectors: [],
  };

  const socketPart: Part = {
    id: "socket-part",
    name: "Socket Part",
    geometry,
    triangleCount: 0,
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    connectors: [],
  };

  const ballCenter: Vec3 = { x: 0, y: 0, z: 0 };
  const radius = 1;

  const ballConnectorId = "ball-1";
  const socketConnectorId = "socket-1";

  ballPart.connectors = [
    {
      id: ballConnectorId,
      partId: ballPart.id,
      type: "ball",
      label: "Ball 1",
      sphere: { center: ballCenter, radius },
    },
  ];

  socketPart.connectors = [
    {
      id: socketConnectorId,
      partId: socketPart.id,
      type: "socket",
      label: "Socket 1",
      socket: {
        center: { x: 0, y: 0, z: 0 },
        radius,
        axis: { x: 0, y: 0, z: 1 },
      },
    },
  ];

  const joint: BallSocketJoint = {
    id: "joint-1",
    type: "ball-socket",
    ballConnectorId,
    socketConnectorId,
    offset: 2,
    twistDeg: 0,
  };

  return { parts: [ballPart, socketPart], joint };
}

function run() {
  const { parts, joint } = createSyntheticPartsAndJoint();
  const snappedParts = applyJointToParts(parts, joint);

  const ballPart = snappedParts.find((part) => part.id === "ball-part");
  const socketPart = snappedParts.find((part) => part.id === "socket-part");

  if (!ballPart || !socketPart || !ballPart.connectors || !socketPart.connectors) {
    throw new Error("Failed to locate parts after snapping.");
  }

  const ballConnector = ballPart.connectors[0];
  const socketConnector = socketPart.connectors[0];

  const ballEuler = new THREE.Euler(0, 0, 0, "XYZ");
  const socketEuler = new THREE.Euler(0, 0, 0, "XYZ");

  const socketCenterWorld = new THREE.Vector3(
    socketConnector.socket.center.x,
    socketConnector.socket.center.y,
    socketConnector.socket.center.z,
  ).add(
    new THREE.Vector3(
      socketPart.position.x,
      socketPart.position.y,
      socketPart.position.z,
    ),
  );

  const socketAxisWorld = new THREE.Vector3(
    socketConnector.socket.axis.x,
    socketConnector.socket.axis.y,
    socketConnector.socket.axis.z,
  ).normalize();

  const expectedBallCenter = socketCenterWorld
    .clone()
    .add(socketAxisWorld.clone().multiplyScalar(joint.offset));

  const ballCenterWorld = new THREE.Vector3(
    ballConnector.sphere.center.x,
    ballConnector.sphere.center.y,
    ballConnector.sphere.center.z,
  )
    .applyEuler(ballEuler)
    .add(
      new THREE.Vector3(
        ballPart.position.x,
        ballPart.position.y,
        ballPart.position.z,
      ),
    );

  const error = expectedBallCenter.distanceTo(ballCenterWorld);
  const maxError = 1e-4;

  if (!Number.isFinite(error) || error > maxError) {
    throw new Error(
      `Joint snap error too large: ${error} (max ${maxError})`,
    );
  }

  // eslint-disable-next-line no-console
  console.log("Joint snap tests passed.");
}

run();
