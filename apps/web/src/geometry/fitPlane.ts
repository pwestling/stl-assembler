import type { Vec3 } from "./fitSphere";

export interface PlaneFitResult {
  normal: Vec3;
}

export function fitPlaneNormalToPoints(
  points: Vec3[],
): PlaneFitResult | null {
  if (points.length < 3) {
    return null;
  }

  const origin = points[0];

  for (let i = 1; i < points.length - 1; i += 1) {
    const p1 = points[i];
    const v1x = p1.x - origin.x;
    const v1y = p1.y - origin.y;
    const v1z = p1.z - origin.z;

    for (let j = i + 1; j < points.length; j += 1) {
      const p2 = points[j];
      const v2x = p2.x - origin.x;
      const v2y = p2.y - origin.y;
      const v2z = p2.z - origin.z;

      const nx = v1y * v2z - v1z * v2y;
      const ny = v1z * v2x - v1x * v2z;
      const nz = v1x * v2y - v1y * v2x;

      const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (length <= 1e-6) {
        continue;
      }

      return {
        normal: {
          x: nx / length,
          y: ny / length,
          z: nz / length,
        },
      };
    }
  }

  return null;
}

