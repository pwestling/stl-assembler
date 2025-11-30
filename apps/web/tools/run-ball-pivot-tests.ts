import * as THREE from "three";
import type { Connector, Part, PartTransformUpdate } from "../src/parts";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function applyPivotAwareRotation(
  part: Part,
  update: PartTransformUpdate,
  selectedConnectorId: string | null,
): Part {
  const nextPosition = {
    ...part.position,
    ...(update.position ?? {}),
  };

  const nextRotation = {
    ...part.rotation,
    ...(update.rotation ?? {}),
  };

  if (!update.rotation) {
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  const connectors: Connector[] | undefined = part.connectors;
  if (!connectors || connectors.length === 0) {
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  const ballConnectors = connectors.filter(
    (connector) => connector.type === "ball",
  );

  if (ballConnectors.length === 0) {
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  let pivotBall = ballConnectors[0];
  if (selectedConnectorId) {
    const selectedBall = ballConnectors.find(
      (connector) => connector.id === selectedConnectorId,
    );
    if (selectedBall) {
      pivotBall = selectedBall;
    }
  }

  const pivotLocal = new THREE.Vector3(
    pivotBall.sphere.center.x,
    pivotBall.sphere.center.y,
    pivotBall.sphere.center.z,
  );

  const prevEuler = new THREE.Euler(
    degreesToRadians(part.rotation.x),
    degreesToRadians(part.rotation.y),
    degreesToRadians(part.rotation.z),
    "XYZ",
  );

  const nextEuler = new THREE.Euler(
    degreesToRadians(nextRotation.x),
    degreesToRadians(nextRotation.y),
    degreesToRadians(nextRotation.z),
    "XYZ",
  );

  const prevPositionVec = new THREE.Vector3(
    part.position.x,
    part.position.y,
    part.position.z,
  );

  const worldPivotBefore = pivotLocal
    .clone()
    .applyEuler(prevEuler)
    .add(prevPositionVec);

  const pivotRotatedAfter = pivotLocal.clone().applyEuler(nextEuler);

  const nextPositionVec = worldPivotBefore.clone().sub(pivotRotatedAfter);

  return {
    ...part,
    position: {
      x: nextPositionVec.x,
      y: nextPositionVec.y,
      z: nextPositionVec.z,
    },
    rotation: nextRotation,
  };
}

function createPartWithBalls(): Part {
  const geometry = new THREE.BufferGeometry();

  const part: Part = {
    id: "part-1",
    name: "Ball Part",
    geometry,
    triangleCount: 0,
    position: { x: 10, y: -5, z: 3 },
    rotation: { x: 0, y: 0, z: 0 },
    connectors: [],
  };

  part.connectors = [
    {
      id: "ball-1",
      partId: part.id,
      type: "ball",
      label: "Ball 1",
      sphere: {
        center: { x: 1, y: 2, z: 3 },
        radius: 1,
      },
    },
    {
      id: "ball-2",
      partId: part.id,
      type: "ball",
      label: "Ball 2",
      sphere: {
        center: { x: -2, y: 0, z: 0 },
        radius: 1,
      },
    },
  ];

  return part;
}

function computeWorldBallCenter(part: Part, connectorId: string): THREE.Vector3 {
  if (!part.connectors) {
    throw new Error("Part has no connectors.");
  }
  const connector = part.connectors.find(
    (entry) => entry.id === connectorId && entry.type === "ball",
  );
  if (!connector) {
    throw new Error(`Ball connector ${connectorId} not found on part.`);
  }

  const euler = new THREE.Euler(
    degreesToRadians(part.rotation.x),
    degreesToRadians(part.rotation.y),
    degreesToRadians(part.rotation.z),
    "XYZ",
  );

  return new THREE.Vector3(
    connector.sphere.center.x,
    connector.sphere.center.y,
    connector.sphere.center.z,
  )
    .applyEuler(euler)
    .add(
      new THREE.Vector3(
        part.position.x,
        part.position.y,
        part.position.z,
      ),
    );
}

function assertAlmostEqualVec3(
  a: THREE.Vector3,
  b: THREE.Vector3,
  maxError: number,
  message: string,
) {
  const error = a.distanceTo(b);
  if (!Number.isFinite(error) || error > maxError) {
    throw new Error(`${message}: error ${error} (max ${maxError})`);
  }
}

function run() {
  const maxError = 1e-4;

  // Case 1: Single-ball behavior using first ball when none selected.
  {
    const part = createPartWithBalls();
    const before = computeWorldBallCenter(part, "ball-1");

    const rotated = applyPivotAwareRotation(
      part,
      { rotation: { y: 45 } },
      null,
    );
    const after = computeWorldBallCenter(rotated, "ball-1");

    assertAlmostEqualVec3(
      before,
      after,
      maxError,
      "Ball 1 world center should remain fixed when rotating with no selected connector",
    );
  }

  // Case 2: Multiple balls – selecting ball-2 uses it as pivot.
  {
    const part = createPartWithBalls();
    const before = computeWorldBallCenter(part, "ball-2");

    const rotated = applyPivotAwareRotation(
      part,
      { rotation: { x: 30, z: 15 } },
      "ball-2",
    );
    const after = computeWorldBallCenter(rotated, "ball-2");

    assertAlmostEqualVec3(
      before,
      after,
      maxError,
      "Ball 2 world center should remain fixed when it is the selected pivot",
    );
  }

  // Case 3: Part without ball connectors behaves like simple transform.
  {
    const geometry = new THREE.BufferGeometry();
    const part: Part = {
      id: "plain-part",
      name: "Plain",
      geometry,
      triangleCount: 0,
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0 },
      connectors: [],
    };

    const rotated = applyPivotAwareRotation(
      part,
      { rotation: { x: 10 } },
      null,
    );

    if (
      rotated.position.x !== part.position.x ||
      rotated.position.y !== part.position.y ||
      rotated.position.z !== part.position.z
    ) {
      throw new Error(
        "Plain part position should not change when no ball connectors exist.",
      );
    }
  }

  // eslint-disable-next-line no-console
  console.log("Ball pivot rotation tests passed.");
}

run();

