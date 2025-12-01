import * as THREE from "three";

export interface PartTransform {
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: {
    x: number;
    y: number;
    z: number;
  };
}

export type ConnectorType = "ball" | "socket" | "face";

export interface ConnectorSphere {
  center: {
    x: number;
    y: number;
    z: number;
  };
  radius: number;
}

export interface ConnectorSocket {
  center: {
    x: number;
    y: number;
    z: number;
  };
  radius: number;
  axis: {
    x: number;
    y: number;
    z: number;
  };
}

export interface BallConnector {
  id: string;
  partId: string;
  type: "ball";
  label: string;
  sphere: ConnectorSphere;
}

export interface SocketConnector {
  id: string;
  partId: string;
  type: "socket";
  label: string;
  socket: ConnectorSocket;
}

export interface ConnectorFace {
  point: {
    x: number;
    y: number;
    z: number;
  };
  normal: {
    x: number;
    y: number;
    z: number;
  };
  boundaryPoints?: Array<{
    x: number;
    y: number;
    z: number;
  }>;
}

export interface FaceConnector {
  id: string;
  partId: string;
  type: "face";
  label: string;
  face: ConnectorFace;
}

export type Connector = BallConnector | SocketConnector | FaceConnector;

export interface BallSocketJoint {
  id: string;
  type: "ball-socket";
  ballConnectorId: string;
  socketConnectorId: string;
  offset: number;
  twistDeg: number;
}

export interface FaceFaceJoint {
  id: string;
  type: "face-face";
  faceAConnectorId: string;
  faceBConnectorId: string;
  offsetNormal: number;     // offset along normal (gap)
  slideX: number;           // slide along face X axis
  slideY: number;           // slide along face Y axis
  twistDeg: number;         // rotation around normal
}

export type Joint = BallSocketJoint | FaceFaceJoint;

export interface Part {
  id: string;
  name: string;
  geometry: THREE.BufferGeometry;
  triangleCount: number;
  position: PartTransform["position"];
  rotation: PartTransform["rotation"];
  connectors?: Connector[];
}

export interface PartTransformUpdate {
  position?: Partial<PartTransform["position"]>;
  rotation?: Partial<PartTransform["rotation"]>;
}

// Type guards
export function isBallSocketJoint(joint: Joint): joint is BallSocketJoint {
  return joint.type === "ball-socket";
}

export function isFaceFaceJoint(joint: Joint): joint is FaceFaceJoint {
  return joint.type === "face-face";
}

export function isBallConnector(connector: Connector): connector is BallConnector {
  return connector.type === "ball";
}

export function isSocketConnector(connector: Connector): connector is SocketConnector {
  return connector.type === "socket";
}

export function isFaceConnector(connector: Connector): connector is FaceConnector {
  return connector.type === "face";
}

// Legacy support - create old-style joint structure
export function createBallSocketJoint(options: {
  id: string;
  ballConnectorId: string;
  socketConnectorId: string;
  offset: number;
  twistDeg: number;
}): BallSocketJoint {
  return {
    id: options.id,
    type: "ball-socket",
    ballConnectorId: options.ballConnectorId,
    socketConnectorId: options.socketConnectorId,
    offset: options.offset,
    twistDeg: options.twistDeg,
  };
}

// Helper function for creating face-face joints
export function createFaceFaceJoint(options: {
  id: string;
  faceAConnectorId: string;
  faceBConnectorId: string;
  offsetNormal: number;
  slideX: number;
  slideY: number;
  twistDeg: number;
}): FaceFaceJoint {
  return {
    id: options.id,
    type: "face-face",
    faceAConnectorId: options.faceAConnectorId,
    faceBConnectorId: options.faceBConnectorId,
    offsetNormal: options.offsetNormal,
    slideX: options.slideX,
    slideY: options.slideY,
    twistDeg: options.twistDeg,
  };
}
