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

export interface Part {
  id: string;
  name: string;
  geometry: THREE.BufferGeometry;
  triangleCount: number;
  position: PartTransform["position"];
  rotation: PartTransform["rotation"];
}

export interface PartTransformUpdate {
  position?: Partial<PartTransform["position"]>;
  rotation?: Partial<PartTransform["rotation"]>;
}
