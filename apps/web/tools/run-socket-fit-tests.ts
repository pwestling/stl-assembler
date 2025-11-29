import type { Vec3 } from "../src/geometry/fitSphere";
import { fitPlaneNormalToPoints } from "../src/geometry/fitPlane";

function run() {
  const center: Vec3 = { x: 1, y: -2, z: 3 };
  const radius = 5;
  const axis: Vec3 = { x: 0, y: 0, z: 1 };

  const points: Vec3[] = [];
  const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];

  for (const angle of angles) {
    points.push({
      x: center.x + radius * Math.cos(angle),
      y: center.y + radius * Math.sin(angle),
      z: center.z,
    });
  }

  const result = fitPlaneNormalToPoints(points);
  if (!result) {
    throw new Error("Socket plane fit failed: no result returned.");
  }

  const dot =
    result.normal.x * axis.x +
    result.normal.y * axis.y +
    result.normal.z * axis.z;

  const alignment = Math.abs(dot);
  const minAlignment = 0.999;

  if (!Number.isFinite(alignment) || alignment < minAlignment) {
    throw new Error(
      `Socket plane normal misaligned: alignment ${alignment} (min ${minAlignment})`,
    );
  }

  // eslint-disable-next-line no-console
  console.log("Socket plane fit tests passed.");
}

run();

