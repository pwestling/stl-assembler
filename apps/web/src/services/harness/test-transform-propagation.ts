#!/usr/bin/env bun

import type { Joint, Part, PartTransformUpdate, Connector } from "../../parts";
import { applyPropagatedPartTransform, applyJointSnapWithPropagation } from "../transformPropagation";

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

function createBallConnector(
  id: string,
  partId: string,
  center: { x: number; y: number; z: number },
): Connector {
  return {
    id,
    partId,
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
  partId: string,
  center: { x: number; y: number; z: number },
  axis: { x: number; y: number; z: number },
): Connector {
  return {
    id,
    partId,
    type: "socket",
    label: `Socket ${id}`,
    socket: {
      center,
      radius: 5,
      axis,
    },
  };
}

function createBallSocketJoint(
  id: string,
  ballConnectorId: string,
  socketConnectorId: string,
  offset = 0,
): Joint {
  return {
    id,
    type: "ball-socket",
    ballConnectorId,
    socketConnectorId,
    offset,
    twistDeg: 0,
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

function rotationsEqual(
  r1: { x: number; y: number; z: number },
  r2: { x: number; y: number; z: number },
  epsilon = 0.001,
): boolean {
  return (
    Math.abs(r1.x - r2.x) < epsilon &&
    Math.abs(r1.y - r2.y) < epsilon &&
    Math.abs(r1.z - r2.z) < epsilon
  );
}

console.log("Testing transform propagation...\n");

// Test 1: No active joint -> only edited part moves.
{
  const partA = createPart("A", { x: 0, y: 0, z: 0 });
  const partB = createPart("B", { x: 10, y: 0, z: 0 });
  const parts = [partA, partB];
  const joints: Joint[] = [];

  const update: PartTransformUpdate = {
    position: { x: 5 },
  };

  const result = applyPropagatedPartTransform({
    parts,
    joints,
    partId: "A",
    update,
    selectedConnectorId: null,
    activeJointId: null,
  });

  console.log("Test 1: No active joint (no propagation)");
  console.log("  Expected A.x = 5, B.x = 10");
  console.log(
    `  Actual A.x = ${result[0]?.position.x}, B.x = ${result[1]?.position.x}`,
  );
  console.log(
    `  Pass: ${
      result[0]?.position.x === 5 && result[1]?.position.x === 10
    }\n`,
  );
}

// Test 2: Active joint involving root -> translation propagates across other joints.
{
  const ball = createBallConnector("ball-1", "A", {
    x: 0,
    y: 0,
    z: 0,
  });
  const socket = createSocketConnector(
    "socket-1",
    "B",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  );

  const partA = createPart("A", { x: 0, y: 0, z: 0 }, undefined, [
    ball,
  ]);
  const partB = createPart("B", { x: 10, y: 0, z: 0 }, undefined, [
    socket,
  ]);
  const parts = [partA, partB];

  const joint = createBallSocketJoint(
    "joint-1",
    ball.id,
    socket.id,
  );
  const joints: Joint[] = [joint];

  const update: PartTransformUpdate = {
    position: { x: 5 },
  };

  const result = applyPropagatedPartTransform({
    parts,
    joints,
    partId: "A",
    update,
    selectedConnectorId: null,
    activeJointId: "joint-1",
  });

  console.log("Test 2: Active joint involving root (propagation with exclusion)");
  console.log(
    "  Expected: A.x = 5, B.x unchanged at 10 (only one part on connected side)",
  );
  console.log(
    `  Actual A.x = ${result[0]?.position.x}, B.x = ${result[1]?.position.x}`,
  );
  console.log(
    `  Pass: ${
      result[0]?.position.x === 5 && result[1]?.position.x === 10
    }\n`,
  );
}

// Test 3: Chain A-B-C with active joint on A-B -> B and C move together, A fixed.
{
  const ballAB = createBallConnector("ball-AB", "A", {
    x: 0,
    y: 0,
    z: 0,
  });
  const socketAB = createSocketConnector(
    "socket-AB",
    "B",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  );
  const ballBC = createBallConnector("ball-BC", "B", {
    x: 0,
    y: 0,
    z: 0,
  });
  const socketBC = createSocketConnector(
    "socket-BC",
    "C",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  );

  const partA = createPart("A", { x: 0, y: 0, z: 0 }, undefined, [
    ballAB,
  ]);
  const partB = createPart(
    "B",
    { x: 10, y: 0, z: 0 },
    undefined,
    [socketAB, ballBC],
  );
  const partC = createPart("C", { x: 20, y: 0, z: 0 }, undefined, [
    socketBC,
  ]);
  const parts = [partA, partB, partC];

  const jointAB = createBallSocketJoint(
    "joint-AB",
    ballAB.id,
    socketAB.id,
  );
  const jointBC = createBallSocketJoint(
    "joint-BC",
    ballBC.id,
    socketBC.id,
  );
  const joints: Joint[] = [jointAB, jointBC];

  const update: PartTransformUpdate = {
    position: { x: 15 },
  };

  const result = applyPropagatedPartTransform({
    parts,
    joints,
    partId: "B",
    update,
    selectedConnectorId: null,
    activeJointId: "joint-AB",
  });

  console.log(
    "Test 3: Chain A-B-C, active joint A-B, translate B.x to 15",
  );
  console.log("  Expected: A.x = 0, B.x = 15, C.x = 25");
  console.log(
    `  Actual: A.x = ${result[0]?.position.x}, B.x = ${result[1]?.position.x}, C.x = ${result[2]?.position.x}`,
  );
  console.log(
    `  Pass: ${
      result[0]?.position.x === 0 &&
      result[1]?.position.x === 15 &&
      result[2]?.position.x === 25
    }\n`,
  );
}

// Test 4: Snap-to-joint propagates delta from moving part to its connected side.
{
  const ballAB = createBallConnector("ball-AB", "A", {
    x: 0,
    y: 0,
    z: 0,
  });
  const socketAB = createSocketConnector(
    "socket-AB",
    "B",
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  );

  const partA = createPart("A", { x: 0, y: 0, z: 0 }, undefined, [
    ballAB,
  ]);
  const partB = createPart("B", { x: 10, y: 0, z: 0 }, undefined, [
    socketAB,
  ]);
  const parts = [partA, partB];

  const jointAB = createBallSocketJoint(
    "joint-AB",
    ballAB.id,
    socketAB.id,
    0,
  );
  const joints: Joint[] = [jointAB];

  const snapped = applyJointSnapWithPropagation(
    parts,
    joints,
    jointAB,
  );

  console.log("Test 4: Snap-to-joint with propagation (two parts)");
  console.log("  Expect ball part A moved toward socket, B fixed");
  console.log(
    `  Initial A.x = 0, B.x = 10; After snap A.x = ${snapped[0]?.position.x}, B.x = ${snapped[1]?.position.x}`,
  );
  console.log(
    `  Pass: ${snapped[1]?.position.x === 10 && snapped[0]?.position.x !== 0}\n`,
  );
}

console.log("Transform propagation tests completed.\n");
