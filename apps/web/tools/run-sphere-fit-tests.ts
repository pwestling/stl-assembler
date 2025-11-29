import { fitSphereToPoints } from "../src/geometry/fitSphere";

function run() {
  const center = { x: 1, y: -2, z: 3 };
  const radius = 5;

  const points = [
    { x: center.x + radius, y: center.y, z: center.z },
    { x: center.x - radius, y: center.y, z: center.z },
    { x: center.x, y: center.y + radius, z: center.z },
    { x: center.x, y: center.y - radius, z: center.z },
    { x: center.x, y: center.y, z: center.z + radius },
    { x: center.x, y: center.y, z: center.z - radius },
  ];

  const result = fitSphereToPoints(points);
  if (!result) {
    throw new Error("Sphere fit failed: no result returned.");
  }

  const centerError = Math.sqrt(
    (result.center.x - center.x) ** 2 +
      (result.center.y - center.y) ** 2 +
      (result.center.z - center.z) ** 2,
  );
  const radiusError = Math.abs(result.radius - radius);

  const maxCenterError = 1e-4;
  const maxRadiusError = 1e-4;

  if (centerError > maxCenterError) {
    throw new Error(
      `Sphere center error too large: ${centerError} (max ${maxCenterError})`,
    );
  }

  if (radiusError > maxRadiusError) {
    throw new Error(
      `Sphere radius error too large: ${radiusError} (max ${maxRadiusError})`,
    );
  }

  // eslint-disable-next-line no-console
  console.log("Sphere fit tests passed.");
}

run();

