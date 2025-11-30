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

export type ConnectorType = "ball" | "socket";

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

export type Connector = BallConnector | SocketConnector;

export interface Joint {
  id: string;
  ballConnectorId: string;
  socketConnectorId: string;
  offset: number;
  twistDeg: number;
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
