import * as THREE from "three";

export interface Part {
  id: string;
  name: string;
  geometry: THREE.BufferGeometry;
  triangleCount: number;
}

