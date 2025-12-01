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

export interface FaceConnectorPlane {
  /** Point on the plane, in part-local coordinates. */
  point: {
    x: number;
    y: number;
    z: number;
  };
  /** Plane normal, in part-local coordinates (unit vector). */
  normal: {
    x: number;
    y: number;
    z: number;
  };
}

export interface FaceConnectorBoundarySample {
  x: number;
  y: number;
  z: number;
}

export interface FaceConnector {
  id: string;
  partId: string;
  type: "face";
  label: string;
  /**
   * Plane definition for the coincident face in part-local space.
   */
  plane: FaceConnectorPlane;
  /**
   * Representative boundary samples for visualization and gizmo sizing.
   * Not necessarily a closed polygon; may be a sparse set of points.
   */
  boundarySamples: FaceConnectorBoundarySample[];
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
  /**
   * Connector IDs for the two coincident faces.
   */
  faceAConnectorId: string;
  faceBConnectorId: string;
  /**
   * Offset along the face normal (gap or penetration).
   * Positive values move the second face along its outward normal.
   */
  offset: number;
  /**
   * 2D slide parameters in the face-local basis.
   */
  slideX: number;
  slideY: number;
  /**
   * Twist rotation around the face normal (degrees).
   */
  twistDeg: number;
}

export type Joint = BallSocketJoint | FaceFaceJoint;

export function isBallSocketJoint(
  joint: Joint,
): joint is BallSocketJoint {
  return joint.type === "ball-socket";
}

export function isFaceFaceJoint(
  joint: Joint,
): joint is FaceFaceJoint {
  return joint.type === "face-face";
}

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
