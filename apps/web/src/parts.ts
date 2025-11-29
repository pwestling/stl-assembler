import * as THREE from "three";

export interface Part {
  id: string;
  name: string;
  geometry: THREE.BufferGeometry;
  triangleCount: number;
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
