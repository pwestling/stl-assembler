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

export type ConnectorType = "ball";

export interface ConnectorSphere {
  center: {
    x: number;
    y: number;
    z: number;
  };
  radius: number;
}

export interface Connector {
  id: string;
  partId: string;
  type: ConnectorType;
  label: string;
  sphere: ConnectorSphere;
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
