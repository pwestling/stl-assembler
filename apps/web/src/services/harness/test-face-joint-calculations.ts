#!/usr/bin/env bun

import { applyJointToParts } from "../jointCalculations";
import type { Part, Joint, FaceConnector, FaceFaceJoint } from "../../parts";
import * as THREE from "three";

// Test utilities
function createFaceConnector(
  id: string, 
  point: { x: number; y: number; z: number },
  normal: { x: number; y: number; z: number }
): FaceConnector {
  return {
    id,
    partId: "test-part",
    type: "face",
    label: `Face ${id}`,
    face: {
      point,
      normal,
    },
  };
}

function createPart(
  id: string,
  position = { x: 0, y: 0, z: 0 },
  rotation = { x: 0, y: 0, z: 0 },
  connectors: FaceConnector[] = [],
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

function anglesEqual(
  a1: { x: number; y: number; z: number },
  a2: { x: number; y: number; z: number },
  epsilon = 0.1,
): boolean {
  // Normalize angles to -180 to 180 range
  const normalize = (angle: number) => {
    while (angle > 180) angle -= 360;
    while (angle < -180) angle += 360;
    return angle;
  };
  
  return (
    Math.abs(normalize(a1.x) - normalize(a2.x)) < epsilon &&
    Math.abs(normalize(a1.y) - normalize(a2.y)) < epsilon &&
    Math.abs(normalize(a1.z) - normalize(a2.z)) < epsilon
  );
}

// Test cases
console.log("Testing face-face joint calculations...\n");

// Test 1: Basic face alignment (faces on opposite sides)
{
  const faceAPart = createPart(
    "face-a-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-a", { x: 0, y: 0, z: 10 }, { x: 0, y: 0, z: 1 })],
  );

  const faceBPart = createPart(
    "face-b-part",
    { x: 50, y: 50, z: 50 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-b", { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: -1 })],
  );

  const joint: FaceFaceJoint = {
    id: "test-joint",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offsetNormal: 0,
    slideX: 0,
    slideY: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([faceAPart, faceBPart], joint);
  const movedFaceA = result.find(p => p.id === "face-a-part")!;

  console.log("Test 1: Basic face alignment");
  console.log(`  Face B is at (50, 50, 50) with face at z=40`);
  console.log(`  Expected face A position: (50, 50, 30)`);
  console.log(`  Actual position: (${movedFaceA.position.x}, ${movedFaceA.position.y}, ${movedFaceA.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedFaceA.position, { x: 50, y: 50, z: 30 })}\n`);
}

// Test 2: Face alignment with normal offset (gap)
{
  const faceAPart = createPart(
    "face-a-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-a", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })],
  );

  const faceBPart = createPart(
    "face-b-part",
    { x: 0, y: 0, z: 100 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-b", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 })],
  );

  const joint: FaceFaceJoint = {
    id: "test-joint",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offsetNormal: 5, // 5mm gap
    slideX: 0,
    slideY: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([faceAPart, faceBPart], joint);
  const movedFaceA = result.find(p => p.id === "face-a-part")!;

  console.log("Test 2: Face alignment with 5mm gap");
  console.log(`  Expected position: (0, 0, 95)`);
  console.log(`  Actual position: (${movedFaceA.position.x}, ${movedFaceA.position.y}, ${movedFaceA.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedFaceA.position, { x: 0, y: 0, z: 95 })}\n`);
}

// Test 3: Face alignment with slide offset
{
  const faceAPart = createPart(
    "face-a-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-a", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })],
  );

  const faceBPart = createPart(
    "face-b-part",
    { x: 0, y: 0, z: 50 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-b", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 })],
  );

  const joint: FaceFaceJoint = {
    id: "test-joint",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offsetNormal: 0,
    slideX: 10,
    slideY: 5,
    twistDeg: 0,
  };

  const result = applyJointToParts([faceAPart, faceBPart], joint);
  const movedFaceA = result.find(p => p.id === "face-a-part")!;

  console.log("Test 3: Face alignment with slide (10, 5)");
  console.log(`  Expected position: (10, 5, 50)`);
  console.log(`  Actual position: (${movedFaceA.position.x}, ${movedFaceA.position.y}, ${movedFaceA.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedFaceA.position, { x: 10, y: 5, z: 50 })}\n`);
}

// Test 4: Face alignment with rotation needed
{
  const faceAPart = createPart(
    "face-a-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-a", { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })], // Normal pointing +X
  );

  const faceBPart = createPart(
    "face-b-part",
    { x: 50, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-b", { x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 })], // Normal pointing -X
  );

  const joint: FaceFaceJoint = {
    id: "test-joint",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offsetNormal: 0,
    slideX: 0,
    slideY: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([faceAPart, faceBPart], joint);
  const movedFaceA = result.find(p => p.id === "face-a-part")!;

  console.log("Test 4: Face alignment with 180° rotation");
  console.log(`  Face A normal was +X, should align to -X`);
  console.log(`  Expected position: (50, 0, 0)`);
  console.log(`  Actual position: (${movedFaceA.position.x}, ${movedFaceA.position.y}, ${movedFaceA.position.z})`);
  console.log(`  Expected rotation includes 180° around Y or Z`);
  console.log(`  Actual rotation: (${movedFaceA.rotation.x}°, ${movedFaceA.rotation.y}°, ${movedFaceA.rotation.z}°)`);
  console.log(`  Pass: ${vectorsEqual(movedFaceA.position, { x: 50, y: 0, z: 0 })}\n`);
}

// Test 5: Face alignment with twist
{
  const faceAPart = createPart(
    "face-a-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-a", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })],
  );

  const faceBPart = createPart(
    "face-b-part",
    { x: 0, y: 0, z: 50 },
    { x: 0, y: 0, z: 0 },
    [createFaceConnector("face-b", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 })],
  );

  const joint: FaceFaceJoint = {
    id: "test-joint",
    type: "face-face",
    faceAConnectorId: "face-a",
    faceBConnectorId: "face-b",
    offsetNormal: 0,
    slideX: 0,
    slideY: 0,
    twistDeg: 45, // 45° twist around normal
  };

  const result = applyJointToParts([faceAPart, faceBPart], joint);
  const movedFaceA = result.find(p => p.id === "face-a-part")!;

  console.log("Test 5: Face alignment with 45° twist");
  console.log(`  Expected position: (0, 0, 50)`);
  console.log(`  Actual position: (${movedFaceA.position.x}, ${movedFaceA.position.y}, ${movedFaceA.position.z})`);
  console.log(`  Expected Z rotation: ~45°`);
  console.log(`  Actual rotation: (${movedFaceA.rotation.x}°, ${movedFaceA.rotation.y}°, ${movedFaceA.rotation.z}°)`);
  console.log(`  Pass: ${vectorsEqual(movedFaceA.position, { x: 0, y: 0, z: 50 })}\n`);
}

console.log("All face-face joint calculation tests completed!");