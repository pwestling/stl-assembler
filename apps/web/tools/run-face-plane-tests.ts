import type { Vec3 } from "../src/geometry/fitSphere";
import {
  computeFaceBasisFromNormal,
  fitFacePlaneToPoints,
} from "../src/geometry/fitFacePlane";

function assertAlmostEqual(
  actual: number,
  expected: number,
  maxError: number,
  message: string,
): void {
  const error = Math.abs(actual - expected);
  if (!Number.isFinite(error) || error > maxError) {
    throw new Error(
      `${message}: got ${actual}, expected ${expected} (max error ${maxError})`,
    );
  }
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function runPlaneFitTests(): void {
  const points: Vec3[] = [];
  const normal: Vec3 = { x: 0, y: 0, z: 1 };
  const d = 2;

  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      points.push({ x, y, z: d });
    }
  }

  const result = fitFacePlaneToPoints(points);
  if (!result) {
    throw new Error("Plane fit failed: no result returned.");
  }

  const dotNormal = dot(result.normal, normal);
  const alignment = Math.abs(dotNormal);
  const maxNormalError = 1e-4;
  assertAlmostEqual(
    alignment,
    1,
    maxNormalError,
    "Plane normal misaligned with expected normal",
  );

  // Point should lie on the plane z = d.
  const maxPointError = 1e-4;
  assertAlmostEqual(
    result.point.z,
    d,
    maxPointError,
    "Plane point is not on expected plane",
  );
}

function runBasisTests(): void {
  const normal: Vec3 = { x: 0.25, y: 0.5, z: Math.sqrt(1 - 0.25 * 0.25 - 0.5 * 0.5) };
  const basis = computeFaceBasisFromNormal(normal);
  if (!basis) {
    throw new Error("Failed to compute face basis.");
  }

  const { normal: n, tangent: t, bitangent: b } = basis;

  const maxOrthoError = 1e-4;
  assertAlmostEqual(dot(n, t), 0, maxOrthoError, "n·t should be 0");
  assertAlmostEqual(dot(n, b), 0, maxOrthoError, "n·b should be 0");
  assertAlmostEqual(dot(t, b), 0, maxOrthoError, "t·b should be 0");

  const maxUnitError = 1e-4;
  assertAlmostEqual(
    Math.hypot(n.x, n.y, n.z),
    1,
    maxUnitError,
    "|n| should be 1",
  );
  assertAlmostEqual(
    Math.hypot(t.x, t.y, t.z),
    1,
    maxUnitError,
    "|t| should be 1",
  );
  assertAlmostEqual(
    Math.hypot(b.x, b.y, b.z),
    1,
    maxUnitError,
    "|b| should be 1",
  );
}

function run() {
  runPlaneFitTests();
  runBasisTests();

  // eslint-disable-next-line no-console
  console.log("Face plane and basis tests passed.");
}

run();

