import * as THREE from "three";

export interface LoadedStl {
  geometry: THREE.BufferGeometry;
  triangleCount: number;
  sourceBuffer?: ArrayBuffer;
}

export async function loadStlFromFile(file: File): Promise<LoadedStl> {
  const arrayBuffer = await file.arrayBuffer();
  const parsed = parseStl(arrayBuffer);
  return {
    ...parsed,
    sourceBuffer: arrayBuffer,
  };
}

export function parseStl(arrayBuffer: ArrayBuffer): LoadedStl {
  if (looksLikeBinaryStl(arrayBuffer)) {
    return parseBinaryStl(arrayBuffer);
  }
  return parseAsciiStl(arrayBuffer);
}

function looksLikeBinaryStl(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 84) {
    return false;
  }

  const view = new DataView(buffer);
  const triangleCount = view.getUint32(80, true);
  const expectedSize = 84 + triangleCount * 50;

  if (expectedSize === buffer.byteLength) {
    return true;
  }

  return false;
}

function parseBinaryStl(buffer: ArrayBuffer): LoadedStl {
  const view = new DataView(buffer);
  const triangleCount = view.getUint32(80, true);

  const positions = new Float32Array(triangleCount * 9);
  let offset = 84;

  for (let i = 0; i < triangleCount; i += 1) {
    // Skip normal (3 float32)
    offset += 12;

    for (let vertexIndex = 0; vertexIndex < 3; vertexIndex += 1) {
      const baseIndex = i * 9 + vertexIndex * 3;
      positions[baseIndex] = view.getFloat32(offset, true);
      positions[baseIndex + 1] = view.getFloat32(offset + 4, true);
      positions[baseIndex + 2] = view.getFloat32(offset + 8, true);
      offset += 12;
    }

    // Skip attribute byte count
    offset += 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  return {
    geometry,
    triangleCount,
  };
}

function parseAsciiStl(buffer: ArrayBuffer): LoadedStl {
  const decoder = new TextDecoder("utf-8");
  const text = decoder.decode(buffer);

  const vertices: number[] = [];
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.toLowerCase().startsWith("vertex")) {
      continue;
    }

    const parts = line.split(/\s+/);
    if (parts.length < 4) {
      continue;
    }

    const x = Number.parseFloat(parts[1]);
    const y = Number.parseFloat(parts[2]);
    const z = Number.parseFloat(parts[3]);

    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
      vertices.push(x, y, z);
    }
  }

  const triangleCount = Math.floor(vertices.length / 9);

  const positions = new Float32Array(triangleCount * 9);
  for (let i = 0; i < triangleCount * 9; i += 1) {
    positions[i] = vertices[i];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  return {
    geometry,
    triangleCount,
  };
}
