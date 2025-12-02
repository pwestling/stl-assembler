import * as THREE from "three";
import type { Part, PartTransformUpdate, Connector } from "../parts";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Finds the appropriate connector to use as a rotation pivot.
 *
 * Priority:
 * - If the selected connector exists on this part, use it (any type).
 * - Otherwise, use the first ball connector (if present).
 * - Otherwise, use the first face connector (if present).
 * - Otherwise, fall back to the first connector on the part.
 */
function findPivotConnector(
  part: Part,
  selectedConnectorId: string | null,
): Connector | null {
  const connectors = part.connectors;
  if (!connectors || connectors.length === 0) {
    return null;
  }

  // Prefer an explicitly selected connector on this part.
  if (selectedConnectorId) {
    const selected = connectors.find(
      (connector) => connector.id === selectedConnectorId,
    );
    if (selected) {
      return selected;
    }
  }

  // Fallbacks when no connector is explicitly selected.
  const ball = connectors.find((connector) => connector.type === "ball");
  if (ball) {
    return ball;
  }

  const face = connectors.find((connector) => connector.type === "face");
  if (face) {
    return face;
  }

  return connectors[0] ?? null;
}

/**
 * Calculates a new position for a part after rotation, keeping a specific
 * point (pivot) fixed in world space.
 */
export function calculatePivotRotation(
  pivotLocal: THREE.Vector3,
  prevRotation: { x: number; y: number; z: number },
  nextRotation: { x: number; y: number; z: number },
  prevPosition: { x: number; y: number; z: number },
): { x: number; y: number; z: number } {
  console.log('Calculating pivot rotation:', {
    pivotLocal,
    prevRotation,
    nextRotation,
    prevPosition
  });
  // Convert rotations to Euler angles
  const prevEuler = new THREE.Euler(
    degreesToRadians(prevRotation.x),
    degreesToRadians(prevRotation.y),
    degreesToRadians(prevRotation.z),
    "XYZ",
  );

  const nextEuler = new THREE.Euler(
    degreesToRadians(nextRotation.x),
    degreesToRadians(nextRotation.y),
    degreesToRadians(nextRotation.z),
    "XYZ",
  );

  const prevPositionVec = new THREE.Vector3(
    prevPosition.x,
    prevPosition.y,
    prevPosition.z,
  );

  // Calculate where the pivot was in world space before rotation
  const worldPivotBefore = pivotLocal
    .clone()
    .applyEuler(prevEuler)
    .add(prevPositionVec);

  // Calculate where the pivot would be after rotation (without position adjustment)
  const pivotRotatedAfter = pivotLocal
    .clone()
    .applyEuler(nextEuler);

  // Calculate position adjustment to keep pivot in same world location
  const nextPositionVec = worldPivotBefore
    .clone()
    .sub(pivotRotatedAfter);

  const result = {
    x: nextPositionVec.x,
    y: nextPositionVec.y,
    z: nextPositionVec.z,
  };
  
  console.log('Pivot rotation result:', {
    worldPivotBefore,
    pivotRotatedAfter,
    nextPosition: result
  });
  
  return result;
}

/**
 * Applies a transform update to a part, handling special logic for
 * rotation around connector pivots.
 */
export function applyPartTransform(
  part: Part,
  update: PartTransformUpdate,
  selectedConnectorId: string | null,
): Part {
  console.log('Applying part transform:', {
    partId: part.id,
    update,
    selectedConnectorId
  });
  const nextPosition = {
    ...part.position,
    ...(update.position ?? {}),
  };

  const nextRotation = {
    ...part.rotation,
    ...(update.rotation ?? {}),
  };

  // If there is no rotation update, just apply position update
  if (!update.rotation) {
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  // Check for connector to use as pivot
  const pivotConnector = findPivotConnector(part, selectedConnectorId);
  if (!pivotConnector) {
    // No connector, rotate around origin
    console.log('No connector found for pivot, rotating around origin');
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  // Calculate pivot rotation. For face connectors we use the plane point as
  // the pivot; for ball/socket connectors we use their centers.
  let pivotLocal: THREE.Vector3;
  if (pivotConnector.type === "ball") {
    pivotLocal = new THREE.Vector3(
      pivotConnector.sphere.center.x,
      pivotConnector.sphere.center.y,
      pivotConnector.sphere.center.z,
    );
  } else if (pivotConnector.type === "socket") {
    pivotLocal = new THREE.Vector3(
      pivotConnector.socket.center.x,
      pivotConnector.socket.center.y,
      pivotConnector.socket.center.z,
    );
  } else {
    pivotLocal = new THREE.Vector3(
      pivotConnector.plane.point.x,
      pivotConnector.plane.point.y,
      pivotConnector.plane.point.z,
    );
  }

  const adjustedPosition = calculatePivotRotation(
    pivotLocal,
    part.rotation,
    nextRotation,
    part.position,
  );

  console.log('Transform with pivot:', {
    partId: part.id,
    pivotConnectorId: pivotConnector.id,
    pivotLocal,
    adjustedPosition
  });

  return {
    ...part,
    position: adjustedPosition,
    rotation: nextRotation,
  };
}
