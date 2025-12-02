import * as THREE from "three";
import type { Part, PartTransformUpdate, Connector } from "../parts";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Finds the appropriate ball connector to use as a rotation pivot.
 * Prioritizes the selected connector if it's a ball on the part,
 * otherwise returns the first ball connector.
 */
function findPivotBallConnector(
  part: Part,
  selectedConnectorId: string | null,
): Connector | null {
  const connectors = part.connectors;
  if (!connectors || connectors.length === 0) {
    return null;
  }

  const ballConnectors = connectors.filter(
    (connector) => connector.type === "ball",
  );

  if (ballConnectors.length === 0) {
    return null;
  }

  // Use selected ball if available
  if (selectedConnectorId) {
    const selectedBall = ballConnectors.find(
      (connector) => connector.id === selectedConnectorId,
    );
    if (selectedBall) {
      return selectedBall;
    }
  }

  // Otherwise use first ball
  return ballConnectors[0];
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
 * rotation around ball connector pivots.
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

  // Check for ball connector to use as pivot
  const pivotBall = findPivotBallConnector(part, selectedConnectorId);
  if (!pivotBall) {
    // No ball connector, rotate around origin
    console.log('No ball connector found for pivot, rotating around origin');
    return {
      ...part,
      position: nextPosition,
      rotation: nextRotation,
    };
  }

  // Calculate pivot rotation
  const pivotLocal = new THREE.Vector3(
    pivotBall.sphere.center.x,
    pivotBall.sphere.center.y,
    pivotBall.sphere.center.z,
  );

  const adjustedPosition = calculatePivotRotation(
    pivotLocal,
    part.rotation,
    nextRotation,
    part.position,
  );

  console.log('Transform with pivot:', {
    partId: part.id,
    pivotBallId: pivotBall.id,
    pivotLocal,
    adjustedPosition
  });

  return {
    ...part,
    position: adjustedPosition,
    rotation: nextRotation,
  };
}