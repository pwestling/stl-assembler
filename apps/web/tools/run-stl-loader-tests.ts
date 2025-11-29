import { parseStl } from "../src/stlLoader";

function createBinaryTestStl(): ArrayBuffer {
  // Minimal binary STL with a single triangle.
  const buffer = new ArrayBuffer(84 + 50);
  const view = new DataView(buffer);

  // Header (80 bytes) left as zeros.
  // Triangle count = 1
  view.setUint32(80, 1, true);

  let offset = 84;

  // Normal (3 float32) – set to (0, 0, 1)
  view.setFloat32(offset, 0, true);
  view.setFloat32(offset + 4, 0, true);
  view.setFloat32(offset + 8, 1, true);
  offset += 12;

  // Three vertices
  const vertices: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ];

  for (const [x, y, z] of vertices) {
    view.setFloat32(offset, x, true);
    view.setFloat32(offset + 4, y, true);
    view.setFloat32(offset + 8, z, true);
    offset += 12;
  }

  // Attribute byte count (uint16)
  view.setUint16(offset, 0, true);

  return buffer;
}

function createAsciiTestStl(): ArrayBuffer {
  const ascii = [
    "solid test",
    "  facet normal 0 0 1",
    "    outer loop",
    "      vertex 0 0 0",
    "      vertex 1 0 0",
    "      vertex 0 1 0",
    "    endloop",
    "  endfacet",
    "endsolid test",
    "",
  ].join("\n");

  const encoder = new TextEncoder();
  return encoder.encode(ascii).buffer;
}

function run() {
  const binaryResult = parseStl(createBinaryTestStl());
  if (binaryResult.triangleCount !== 1) {
    throw new Error(
      `Binary STL test failed: expected 1 triangle, got ${binaryResult.triangleCount}`,
    );
  }

  const asciiResult = parseStl(createAsciiTestStl());
  if (asciiResult.triangleCount !== 1) {
    throw new Error(
      `ASCII STL test failed: expected 1 triangle, got ${asciiResult.triangleCount}`,
    );
  }

  // eslint-disable-next-line no-console
  console.log("STL loader tests passed.");
}

run();

