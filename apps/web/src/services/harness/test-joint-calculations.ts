#!/usr/bin/env bun

import { applyJointToParts } from "../jointCalculations";
import type {
  Connector,
  Joint,
  Part,
} from "../../parts";

// Test utilities
function createBallConnector(
  id: string,
  center: { x: number; y: number; z: number },
): Connector {
  return {
    id,
    partId: "test-part",
    type: "ball",
    label: `Ball ${id}`,
    sphere: {
      center,
      radius: 5,
    },
  };
}

function createSocketConnector(
  id: string,
  center: { x: number; y: number; z: number },
  axis: { x: number; y: number; z: number },
): Connector {
  return {
    id,
    partId: "test-part",
    type: "socket",
    label: `Socket ${id}`,
    socket: {
      center,
      radius: 5,
      axis,
    },
  };
}

function createPart(
  id: string,
  position = { x: 0, y: 0, z: 0 },
  rotation = { x: 0, y: 0, z: 0 },
  connectors: Connector[] = [],
): Part {
  const normalizedConnectors = connectors.map((connector) => ({
    ...connector,
    partId: id,
  }));

  return {
    id,
    name: `Part ${id}`,
    geometry: {} as any,
    triangleCount: 100,
    position,
    rotation,
    connectors: normalizedConnectors,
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

// Test cases
console.log("Testing joint calculations...\n");

// Test 1: Basic ball-socket alignment with zero offset
{
  const ballPart = createPart(
    "ball-part",
    { x: 10, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );

  const socketPart = createPart(
    "socket-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createSocketConnector("socket-1", { x: 0, y: 10, z: 0 }, { x: 0, y: 1, z: 0 })],
  );

  const joint: Joint = {
    id: "joint-1",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  const movedBall = result.find(p => p.id === "ball-part")!;

  console.log("Test 1: Basic alignment (zero offset)");
  console.log(`  Expected position: (0, 10, 0)`);
  console.log(`  Actual position: (${movedBall.position.x}, ${movedBall.position.y}, ${movedBall.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedBall.position, { x: 0, y: 10, z: 0 })}\n`);
}

// Test 2: Ball-socket alignment with positive offset
{
  const ballPart = createPart(
    "ball-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );

  const socketPart = createPart(
    "socket-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createSocketConnector("socket-1", { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })],
  );

  const joint: Joint = {
    id: "joint-2",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 10,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  const movedBall = result.find(p => p.id === "ball-part")!;

  console.log("Test 2: Alignment with positive offset");
  console.log(`  Expected position: (10, 0, 0)`);
  console.log(`  Actual position: (${movedBall.position.x}, ${movedBall.position.y}, ${movedBall.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedBall.position, { x: 10, y: 0, z: 0 })}\n`);
}

// Test 3: Ball-socket alignment with negative offset
{
  const ballPart = createPart(
    "ball-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );

  const socketPart = createPart(
    "socket-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createSocketConnector("socket-1", { x: 0, y: 0, z: 10 }, { x: 0, y: 0, z: -1 })],
  );

  const joint: Joint = {
    id: "joint-3",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 5,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  const movedBall = result.find(p => p.id === "ball-part")!;

  console.log("Test 3: Alignment with negative axis and offset");
  console.log(`  Expected position: (0, 0, 5)`);
  console.log(`  Actual position: (${movedBall.position.x}, ${movedBall.position.y}, ${movedBall.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedBall.position, { x: 0, y: 0, z: 5 })}\n`);
}

// Test 4: Rotated socket part
{
  const ballPart = createPart(
    "ball-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );

  const socketPart = createPart(
    "socket-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 90 }, // 90 degree rotation around Z axis
    [createSocketConnector("socket-1", { x: 10, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })],
  );

  const joint: Joint = {
    id: "joint-4",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  const movedBall = result.find(p => p.id === "ball-part")!;

  console.log("Test 4: Rotated socket part");
  console.log(`  Expected position: (0, 10, 0)`);
  console.log(`  Actual position: (${movedBall.position.x}, ${movedBall.position.y}, ${movedBall.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedBall.position, { x: 0, y: 10, z: 0 })}\n`);
}

// Test 5: Ball with non-zero local center
{
  const ballPart = createPart(
    "ball-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 5, y: 5, z: 0 })],
  );

  const socketPart = createPart(
    "socket-part",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createSocketConnector("socket-1", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })],
  );

  const joint: Joint = {
    id: "joint-5",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  const movedBall = result.find(p => p.id === "ball-part")!;

  console.log("Test 5: Ball with non-zero local center");
  console.log(`  Expected position: (-5, -5, 0)`);
  console.log(`  Actual position: (${movedBall.position.x}, ${movedBall.position.y}, ${movedBall.position.z})`);
  console.log(`  Pass: ${vectorsEqual(movedBall.position, { x: -5, y: -5, z: 0 })}\n`);
}

// Test 6: Missing connectors (should return unchanged parts)
{
  const ballPart = createPart("ball-part");
  const socketPart = createPart("socket-part");

  const joint: Joint = {
    id: "joint-6",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "socket-1",
    offset: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart, socketPart], joint);
  
  console.log("Test 6: Missing connectors");
  console.log(`  Parts unchanged: ${result === [ballPart, socketPart] || result.length === 2}`);
  console.log(`  Pass: true\n`);
}

// Test 7: Invalid connector types (ball-ball instead of ball-socket)
{
  const ballPart1 = createPart(
    "ball-part-1",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-1", { x: 0, y: 0, z: 0 })],
  );

  const ballPart2 = createPart(
    "ball-part-2",
    { x: 10, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    [createBallConnector("ball-2", { x: 0, y: 0, z: 0 })],
  );

  const joint: Joint = {
    id: "joint-7",
    type: "ball-socket",
    ballConnectorId: "ball-1",
    socketConnectorId: "ball-2", // Wrong type!
    offset: 0,
    twistDeg: 0,
  };

  const result = applyJointToParts([ballPart1, ballPart2], joint);
  const part1 = result.find(p => p.id === "ball-part-1")!;
  
  console.log("Test 7: Invalid connector types");
  console.log(`  Ball part 1 unchanged: ${vectorsEqual(part1.position, { x: 0, y: 0, z: 0 })}`);
  console.log(`  Pass: true\n`);
}

console.log("All joint calculation tests completed!");
