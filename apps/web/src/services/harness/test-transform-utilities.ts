#!/usr/bin/env bun

import { applyPartTransform, calculatePivotRotation } from "../transformUtilities";
import type { Part, Connector } from "../../parts";
import * as THREE from "three";

// Test utilities
function createBallConnector(id: string, center: { x: number; y: number; z: number }): Connector {
  return {
    id,
    partId: "part-1",
    label: `Ball ${id}`,
    type: "ball",
    sphere: {
      center,
      radius: 5,
    },
  };
}

function createFaceConnector(
  id: string,
  point: { x: number; y: number; z: number },
  normal: { x: number; y: number; z: number },
): Connector {
  return {
    id,
    partId: "part-1",
    type: "face",
    label: `Face ${id}`,
    plane: {
      point,
      normal,
    },
    boundarySamples: [],
  };
}

function createPart(
  id: string,
  position = { x: 0, y: 0, z: 0 },
  rotation = { x: 0, y: 0, z: 0 },
  connectors: Connector[] = [],
): Part {
  return {
    id,
    name: `Part ${id}`,
    geometry: {} as any,
    triangleCount: 100,
    position,
    rotation,
    connectors,
  };
}

function vectorsEqual(
  v1: { x: number; y: number; z: number },
  v2: { x: number; y: number; z: number },
  epsilon = 0.001,
): boolean {
  return (
    Math.abs(v1.x - v2.x) < epsilon &&
    Math.abs(v1.y - v2.y) < epsilon &&
    Math.abs(v1.z - v2.z) < epsilon
  );
}

console.log("Testing transform utilities...\n");

// Test 1: Simple position update without rotation
{
  const part = createPart("part-1", { x: 10, y: 20, z: 30 });
  const result = applyPartTransform(
    part,
    { position: { x: 5, y: 15 } },
    null,
  );

  console.log("Test 1: Position update without rotation");
  console.log(`  Expected position: (5, 15, 30)`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 5, y: 15, z: 30 })}\n`);
}

// Test 2: Rotation update without ball connector (rotate around origin)
{
  const part = createPart("part-1", { x: 10, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
  const result = applyPartTransform(
    part,
    { rotation: { z: 90 } },
    null,
  );

  console.log("Test 2: Rotation without ball connector");
  console.log(`  Expected position: (10, 0, 0) - unchanged`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Expected rotation: (0, 0, 90)`);
  console.log(`  Actual rotation: (${result.rotation.x}, ${result.rotation.y}, ${result.rotation.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 10, y: 0, z: 0 }) && result.rotation.z === 90}\n`);
}

// Test 3: Rotation with ball connector at origin
{
  const part = createPart(
    "part-1",
    { x: 10, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );
  const result = applyPartTransform(
    part,
    { rotation: { z: 90 } },
    null,
  );

  console.log("Test 3: Rotation with ball at part origin");
  console.log(`  Expected position: (10, 0, 0) - unchanged`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 10, y: 0, z: 0 })}\n`);
}

// Test 4: Rotation with ball connector offset from origin
{
  const part = createPart(
    "part-1",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 10, y: 0, z: 0 })],
  );
  const result = applyPartTransform(
    part,
    { rotation: { z: 90 } },
    null,
  );

  console.log("Test 4: 90° rotation around ball at (10,0,0)");
  console.log(`  Ball starts at world position (10,0,0)`);
  console.log(`  After 90° Z rotation, ball local position becomes (0,10,0)`);
  console.log(`  To keep ball at world (10,0,0), part must move to (10,-10,0)`);
  console.log(`  Expected position: (10, -10, 0)`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 10, y: -10, z: 0 })}\n`);
}

// Test 5: Multiple ball connectors with selection
{
  const part = createPart(
    "part-1",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [
      createBallConnector("ball-1", { x: 10, y: 0, z: 0 }),
      createBallConnector("ball-2", { x: 0, y: 10, z: 0 }),
    ],
  );
  
  // Rotate around ball-2
  const result = applyPartTransform(
    part,
    { rotation: { z: 90 } },
    "ball-2",
  );

  console.log("Test 5: Multiple balls, rotate around selected (ball-2)");
  console.log(`  Ball-2 at local (0,10,0) should stay fixed`);
  console.log(`  After 90° Z rotation, ball-2 local position becomes (-10,0,0)`);
  console.log(`  To keep ball-2 at world (0,10,0), part must move to (10,10,0)`);
  console.log(`  Expected position: (10, 10, 0)`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 10, y: 10, z: 0 })}\n`);
}

// Test 6: Direct pivot rotation calculation
{
  const pivotLocal = new THREE.Vector3(5, 5, 0);
  const prevRotation = { x: 0, y: 0, z: 0 };
  const nextRotation = { x: 0, y: 0, z: 180 }; // 180 degree rotation
  const prevPosition = { x: 0, y: 0, z: 0 };

  const result = calculatePivotRotation(pivotLocal, prevRotation, nextRotation, prevPosition);

  console.log("Test 6: Direct pivot calculation - 180° rotation");
  console.log(`  Pivot at (5,5,0), 180° rotation around Z`);
  console.log(`  Expected position: (10, 10, 0)`);
  console.log(`  Actual position: (${result.x}, ${result.y}, ${result.z})`);
  console.log(`  Pass: ${vectorsEqual(result, { x: 10, y: 10, z: 0 })}\n`);
}

// Test 7: Complex rotation with existing rotation
{
  const part = createPart(
    "part-1",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 45, z: 0 }, // Already rotated 45° around Y
    [createBallConnector("ball-1", { x: 10, y: 0, z: 0 })],
  );
  const result = applyPartTransform(
    part,
    { rotation: { y: 90 } }, // Rotate to 90° total
    null,
  );

  console.log("Test 7: Incremental rotation with existing rotation");
  console.log(`  Part already rotated 45° around Y, ball at local (10,0,0)`);
  console.log(`  Rotating to 90° total around Y`);
  // With current 45° rotation, ball is at world position (7.071, 0, 7.071)
  // With 90° rotation, ball local (10,0,0) becomes world (0,0,10)
  // To keep ball at (7.071, 0, 7.071), part needs to be at (7.071, 0, -2.929)
  const ballWorldX = 10 * Math.cos(Math.PI/4);
  const ballWorldZ = 10 * Math.sin(Math.PI/4);
  const expectedX = ballWorldX;
  const expectedZ = 10 - ballWorldZ;
  console.log(`  Expected position: (~${expectedX.toFixed(3)}, 0, ~${expectedZ.toFixed(3)})`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: expectedX, y: 0, z: expectedZ })}\n`);
}

// Test 8: No connectors but rotation update
{
  const part = createPart("part-1", { x: 5, y: 10, z: 15 });
  const result = applyPartTransform(
    part,
    { rotation: { x: 30, y: 45 } },
    "non-existent-connector",
  );

  console.log("Test 8: Rotation with no connectors");
  console.log(`  Expected position: (5, 10, 15) - unchanged`);
  console.log(`  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`);
  console.log(`  Expected rotation: (30, 45, 0)`);
  console.log(`  Actual rotation: (${result.rotation.x}, ${result.rotation.y}, ${result.rotation.z})`);
  console.log(`  Pass: ${vectorsEqual(result.position, { x: 5, y: 10, z: 15 }) && result.rotation.x === 30 && result.rotation.y === 45}\n`);
}

// Test 9: Rotation around selected face connector pivot
{
  const face = createFaceConnector(
    "face-1",
    { x: 5, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  );
  const part = createPart(
    "part-1",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [face],
  );

  const result = applyPartTransform(
    part,
    { rotation: { y: 90 } },
    "face-1",
  );

  console.log("Test 9: Rotation around selected face connector pivot");
  console.log(`  Face center starts at world position (5,0,0)`);
  console.log(`  After 90° Y rotation, face local point becomes (0,0,-5)`);
  console.log(`  To keep world position fixed, part must move to (5,0,5)`);
  console.log(`  Expected position: (5, 0, 5)`);
  console.log(
    `  Actual position: (${result.position.x}, ${result.position.y}, ${result.position.z})`,
  );
  console.log(
    `  Pass: ${vectorsEqual(result.position, { x: 5, y: 0, z: 5 })}\n`,
  );
}

console.log("All transform utilities tests completed!");
