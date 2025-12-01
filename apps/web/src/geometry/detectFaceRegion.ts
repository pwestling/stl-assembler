import * as THREE from "three";

interface FaceDetectionResult {
  plane: {
    point: THREE.Vector3;
    normal: THREE.Vector3;
  };
  boundaryPoints: THREE.Vector3[];
  triangleIndices: number[];
}

/**
 * Detects a planar face region starting from a clicked triangle.
 * Expands to neighboring triangles that have normals within the angle threshold.
 * 
 * @param geometry The mesh geometry
 * @param startTriangleIndex Index of the triangle that was clicked
 * @param angleThresholdDegrees Maximum angle difference between normals (default 5°)
 * @returns The detected face region with plane parameters and boundary
 */
export function detectFaceRegion(
  geometry: THREE.BufferGeometry,
  startTriangleIndex: number,
  angleThresholdDegrees = 5
): FaceDetectionResult | null {
  const position = geometry.attributes.position;
  const index = geometry.index;
  
  if (!position || !index) {
    return null;
  }

  const angleThreshold = (angleThresholdDegrees * Math.PI) / 180;
  
  // Build triangle adjacency data structure
  const adjacency = buildTriangleAdjacency(geometry);
  
  // Get initial triangle normal
  const startNormal = getTriangleNormal(geometry, startTriangleIndex);
  if (!startNormal) {
    return null;
  }
  
  // Flood-fill to find all coplanar triangles
  const visitedTriangles = new Set<number>();
  const triangleQueue: number[] = [startTriangleIndex];
  const regionTriangles: number[] = [];
  
  while (triangleQueue.length > 0) {
    const currentTriangle = triangleQueue.shift()!;
    
    if (visitedTriangles.has(currentTriangle)) {
      continue;
    }
    
    visitedTriangles.add(currentTriangle);
    
    // Check if triangle normal is within threshold
    const triangleNormal = getTriangleNormal(geometry, currentTriangle);
    if (!triangleNormal) {
      continue;
    }
    
    const angleDiff = Math.acos(Math.min(1, Math.abs(startNormal.dot(triangleNormal))));
    if (angleDiff > angleThreshold) {
      continue;
    }
    
    // Add triangle to region
    regionTriangles.push(currentTriangle);
    
    // Add unvisited neighbors to queue
    const neighbors = adjacency.get(currentTriangle) || [];
    for (const neighbor of neighbors) {
      if (!visitedTriangles.has(neighbor)) {
        triangleQueue.push(neighbor);
      }
    }
  }
  
  // Extract all vertices from region triangles
  const regionPoints: THREE.Vector3[] = [];
  for (const triangleIdx of regionTriangles) {
    const i0 = index.getX(triangleIdx * 3);
    const i1 = index.getX(triangleIdx * 3 + 1);
    const i2 = index.getX(triangleIdx * 3 + 2);
    
    regionPoints.push(
      new THREE.Vector3(position.getX(i0), position.getY(i0), position.getZ(i0)),
      new THREE.Vector3(position.getX(i1), position.getY(i1), position.getZ(i1)),
      new THREE.Vector3(position.getX(i2), position.getY(i2), position.getZ(i2))
    );
  }
  
  // Fit plane to all points in region
  const { point, normal } = fitPlaneToPoints(regionPoints);
  
  // Find boundary edges and extract boundary points
  const boundaryEdges = findBoundaryEdges(geometry, regionTriangles);
  const boundaryPoints = extractBoundaryPoints(geometry, boundaryEdges);
  
  return {
    plane: { point, normal },
    boundaryPoints,
    triangleIndices: regionTriangles
  };
}

/**
 * Builds a map of triangle index to adjacent triangle indices.
 * Two triangles are adjacent if they share an edge.
 */
function buildTriangleAdjacency(geometry: THREE.BufferGeometry): Map<number, number[]> {
  const index = geometry.index!;
  const triangleCount = index.count / 3;
  const adjacency = new Map<number, number[]>();
  
  // Build edge to triangle map
  const edgeToTriangles = new Map<string, number[]>();
  
  for (let i = 0; i < triangleCount; i++) {
    const i0 = index.getX(i * 3);
    const i1 = index.getX(i * 3 + 1);
    const i2 = index.getX(i * 3 + 2);
    
    // Three edges per triangle
    const edges = [
      [Math.min(i0, i1), Math.max(i0, i1)],
      [Math.min(i1, i2), Math.max(i1, i2)],
      [Math.min(i2, i0), Math.max(i2, i0)]
    ];
    
    for (const [v0, v1] of edges) {
      const edgeKey = `${v0}-${v1}`;
      if (!edgeToTriangles.has(edgeKey)) {
        edgeToTriangles.set(edgeKey, []);
      }
      edgeToTriangles.get(edgeKey)!.push(i);
    }
  }
  
  // Build adjacency from edge map
  for (const triangles of edgeToTriangles.values()) {
    for (let i = 0; i < triangles.length; i++) {
      for (let j = i + 1; j < triangles.length; j++) {
        const t1 = triangles[i];
        const t2 = triangles[j];
        
        if (!adjacency.has(t1)) adjacency.set(t1, []);
        if (!adjacency.has(t2)) adjacency.set(t2, []);
        
        adjacency.get(t1)!.push(t2);
        adjacency.get(t2)!.push(t1);
      }
    }
  }
  
  return adjacency;
}

/**
 * Gets the normal vector for a triangle.
 */
function getTriangleNormal(geometry: THREE.BufferGeometry, triangleIndex: number): THREE.Vector3 | null {
  const position = geometry.attributes.position;
  const index = geometry.index;
  
  if (!position || !index || triangleIndex * 3 + 2 >= index.count) {
    return null;
  }
  
  const i0 = index.getX(triangleIndex * 3);
  const i1 = index.getX(triangleIndex * 3 + 1);
  const i2 = index.getX(triangleIndex * 3 + 2);
  
  const v0 = new THREE.Vector3(position.getX(i0), position.getY(i0), position.getZ(i0));
  const v1 = new THREE.Vector3(position.getX(i1), position.getY(i1), position.getZ(i1));
  const v2 = new THREE.Vector3(position.getX(i2), position.getY(i2), position.getZ(i2));
  
  const edge1 = v1.clone().sub(v0);
  const edge2 = v2.clone().sub(v0);
  const normal = edge1.cross(edge2).normalize();
  
  return normal;
}

/**
 * Fits a plane to a set of 3D points using least squares.
 */
function fitPlaneToPoints(points: THREE.Vector3[]): { point: THREE.Vector3; normal: THREE.Vector3 } {
  if (points.length < 3) {
    throw new Error("Need at least 3 points to fit a plane");
  }
  
  // Calculate centroid
  const centroid = new THREE.Vector3();
  for (const point of points) {
    centroid.add(point);
  }
  centroid.divideScalar(points.length);
  
  // Build covariance matrix
  let xx = 0, xy = 0, xz = 0;
  let yy = 0, yz = 0;
  let zz = 0;
  
  for (const point of points) {
    const dx = point.x - centroid.x;
    const dy = point.y - centroid.y;
    const dz = point.z - centroid.z;
    
    xx += dx * dx;
    xy += dx * dy;
    xz += dx * dz;
    yy += dy * dy;
    yz += dy * dz;
    zz += dz * dz;
  }
  
  // Create covariance matrix
  const covMatrix = new THREE.Matrix3();
  covMatrix.set(
    xx, xy, xz,
    xy, yy, yz,
    xz, yz, zz
  );
  
  // Find smallest eigenvalue/eigenvector (normal to plane)
  // For simplicity, use iterative power method to find largest eigenvalue
  // of the inverse (which corresponds to smallest of original)
  const normal = findSmallestEigenvector(covMatrix);
  
  return { point: centroid, normal };
}

/**
 * Finds the eigenvector corresponding to the smallest eigenvalue.
 * This represents the normal to the best-fit plane.
 */
function findSmallestEigenvector(matrix: THREE.Matrix3): THREE.Vector3 {
  // For a 3x3 symmetric matrix, we can compute eigenvalues analytically
  // But for simplicity, we'll use the fact that for a plane fit,
  // the normal is perpendicular to the two principal components
  
  // Extract matrix elements
  const m = matrix.elements;
  const a11 = m[0], a12 = m[1], a13 = m[2];
  const a22 = m[4], a23 = m[5];
  const a33 = m[8];
  
  // Compute characteristic polynomial coefficients
  const trace = a11 + a22 + a33;
  const minorSum = a11*a22 + a11*a33 + a22*a33 - a12*a12 - a13*a13 - a23*a23;
  const det = a11*(a22*a33 - a23*a23) - a12*(a12*a33 - a13*a23) + a13*(a12*a23 - a13*a22);
  
  // Find eigenvalues (roots of characteristic polynomial)
  // For now, use a simple iterative method
  let minEigenvalue = Infinity;
  let eigenvector = new THREE.Vector3(0, 0, 1);
  
  // Try several starting vectors
  const testVectors = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 1, 0).normalize(),
    new THREE.Vector3(1, 0, 1).normalize(),
    new THREE.Vector3(0, 1, 1).normalize(),
    new THREE.Vector3(1, 1, 1).normalize()
  ];
  
  for (const startVector of testVectors) {
    const v = startVector.clone();
    
    // Inverse iteration to find smallest eigenvalue
    for (let i = 0; i < 10; i++) {
      // Apply (A - μI)^(-1) where μ is close to smallest eigenvalue
      const shifted = matrix.clone();
      // Don't shift for first iterations
      
      // Solve Ax = v for x
      const result = solveLinearSystem(shifted, v);
      if (result) {
        v.copy(result).normalize();
      }
    }
    
    // Compute Rayleigh quotient to get eigenvalue
    const Av = v.clone().applyMatrix3(matrix);
    const eigenvalue = v.dot(Av) / v.dot(v);
    
    if (eigenvalue < minEigenvalue) {
      minEigenvalue = eigenvalue;
      eigenvector = v.clone();
    }
  }
  
  return eigenvector.normalize();
}

/**
 * Solves the linear system Ax = b using Gaussian elimination.
 */
function solveLinearSystem(A: THREE.Matrix3, b: THREE.Vector3): THREE.Vector3 | null {
  // Create augmented matrix
  const m = A.elements.slice();
  const aug = [b.x, b.y, b.z];
  
  // Forward elimination
  for (let i = 0; i < 3; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < 3; k++) {
      if (Math.abs(m[k * 3 + i]) > Math.abs(m[maxRow * 3 + i])) {
        maxRow = k;
      }
    }
    
    // Swap rows
    if (maxRow !== i) {
      for (let k = 0; k < 3; k++) {
        const temp = m[i * 3 + k];
        m[i * 3 + k] = m[maxRow * 3 + k];
        m[maxRow * 3 + k] = temp;
      }
      const temp = aug[i];
      aug[i] = aug[maxRow];
      aug[maxRow] = temp;
    }
    
    // Check for zero pivot
    if (Math.abs(m[i * 3 + i]) < 1e-10) {
      return null;
    }
    
    // Eliminate column
    for (let k = i + 1; k < 3; k++) {
      const factor = m[k * 3 + i] / m[i * 3 + i];
      for (let j = i; j < 3; j++) {
        m[k * 3 + j] -= factor * m[i * 3 + j];
      }
      aug[k] -= factor * aug[i];
    }
  }
  
  // Back substitution
  const x = new THREE.Vector3();
  const solution = [0, 0, 0];
  
  for (let i = 2; i >= 0; i--) {
    solution[i] = aug[i];
    for (let j = i + 1; j < 3; j++) {
      solution[i] -= m[i * 3 + j] * solution[j];
    }
    solution[i] /= m[i * 3 + i];
  }
  
  x.set(solution[0], solution[1], solution[2]);
  return x;
}

/**
 * Finds boundary edges of a region (edges that belong to only one triangle in the region).
 */
function findBoundaryEdges(geometry: THREE.BufferGeometry, regionTriangles: number[]): Array<[number, number]> {
  const index = geometry.index!;
  const edgeCount = new Map<string, number>();
  const edges: Array<[number, number]> = [];
  
  // Count how many times each edge appears in the region
  for (const triangleIdx of regionTriangles) {
    const i0 = index.getX(triangleIdx * 3);
    const i1 = index.getX(triangleIdx * 3 + 1);
    const i2 = index.getX(triangleIdx * 3 + 2);
    
    const triangleEdges = [
      [Math.min(i0, i1), Math.max(i0, i1)],
      [Math.min(i1, i2), Math.max(i1, i2)],
      [Math.min(i2, i0), Math.max(i2, i0)]
    ];
    
    for (const [v0, v1] of triangleEdges) {
      const edgeKey = `${v0}-${v1}`;
      edgeCount.set(edgeKey, (edgeCount.get(edgeKey) || 0) + 1);
      edges.push([v0, v1]);
    }
  }
  
  // Boundary edges appear exactly once
  const boundaryEdges: Array<[number, number]> = [];
  for (const [edgeKey, count] of edgeCount) {
    if (count === 1) {
      const [v0, v1] = edgeKey.split('-').map(Number);
      boundaryEdges.push([v0, v1]);
    }
  }
  
  return boundaryEdges;
}

/**
 * Extracts ordered boundary points from boundary edges.
 */
function extractBoundaryPoints(
  geometry: THREE.BufferGeometry,
  boundaryEdges: Array<[number, number]>
): THREE.Vector3[] {
  if (boundaryEdges.length === 0) {
    return [];
  }
  
  const position = geometry.attributes.position;
  
  // Build adjacency for boundary vertices
  const vertexEdges = new Map<number, number[]>();
  for (const [v0, v1] of boundaryEdges) {
    if (!vertexEdges.has(v0)) vertexEdges.set(v0, []);
    if (!vertexEdges.has(v1)) vertexEdges.set(v1, []);
    vertexEdges.get(v0)!.push(v1);
    vertexEdges.get(v1)!.push(v0);
  }
  
  // Extract connected boundary loops
  const visited = new Set<number>();
  const boundaryLoops: number[][] = [];
  
  for (const [startVertex] of vertexEdges) {
    if (visited.has(startVertex)) continue;
    
    const loop: number[] = [];
    let current = startVertex;
    let previous = -1;
    
    do {
      visited.add(current);
      loop.push(current);
      
      const neighbors = vertexEdges.get(current) || [];
      const next = neighbors.find(v => v !== previous && !visited.has(v));
      
      if (next === undefined) {
        // Check if we can close the loop
        if (neighbors.includes(startVertex) && loop.length > 2) {
          // Loop is complete
          break;
        } else {
          // Dead end, this shouldn't happen with proper boundary edges
          break;
        }
      }
      
      previous = current;
      current = next;
    } while (current !== startVertex && loop.length < boundaryEdges.length * 2);
    
    if (loop.length > 2) {
      boundaryLoops.push(loop);
    }
  }
  
  // Convert largest loop to points (main boundary)
  if (boundaryLoops.length === 0) {
    return [];
  }
  
  const mainLoop = boundaryLoops.reduce((a, b) => a.length > b.length ? a : b);
  const boundaryPoints: THREE.Vector3[] = [];
  
  for (const vertexIndex of mainLoop) {
    boundaryPoints.push(new THREE.Vector3(
      position.getX(vertexIndex),
      position.getY(vertexIndex),
      position.getZ(vertexIndex)
    ));
  }
  
  return boundaryPoints;
}