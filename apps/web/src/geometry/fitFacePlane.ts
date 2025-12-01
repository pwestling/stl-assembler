import type { Vec3 } from "./fitSphere";

export interface FacePlaneFitResult {
  point: Vec3;
  normal: Vec3;
}

export interface FaceBasis {
  normal: Vec3;
  tangent: Vec3;
  bitangent: Vec3;
}

/**
 * Fits a plane to a set of 3D points using a least-squares method based on
 * the covariance matrix eigenvalue decomposition.
 *
 * The returned plane is represented by a point on the plane (the centroid)
 * and a unit-length normal vector.
 */
export function fitFacePlaneToPoints(
  points: Vec3[],
): FacePlaneFitResult | null {
  if (points.length < 3) {
    return null;
  }

  let cx = 0;
  let cy = 0;
  let cz = 0;

  for (const point of points) {
    cx += point.x;
    cy += point.y;
    cz += point.z;
  }

  const invCount = 1 / points.length;
  cx *= invCount;
  cy *= invCount;
  cz *= invCount;

  // Compute covariance matrix of centered points.
  let xx = 0;
  let xy = 0;
  let xz = 0;
  let yy = 0;
  let yz = 0;
  let zz = 0;

  for (const point of points) {
    const rx = point.x - cx;
    const ry = point.y - cy;
    const rz = point.z - cz;

    xx += rx * rx;
    xy += rx * ry;
    xz += rx * rz;
    yy += ry * ry;
    yz += ry * rz;
    zz += rz * rz;
  }

  const eigen = eigenDecompositionSymmetric3x3(
    xx,
    xy,
    xz,
    yy,
    yz,
    zz,
  );

  if (!eigen) {
    return null;
  }

  // The plane normal is the eigenvector corresponding to the smallest eigenvalue.
  let minIndex = 0;
  if (eigen.eigenvalues[1] < eigen.eigenvalues[minIndex]) {
    minIndex = 1;
  }
  if (eigen.eigenvalues[2] < eigen.eigenvalues[minIndex]) {
    minIndex = 2;
  }

  const n = eigen.eigenvectors[minIndex];
  const length = Math.hypot(n.x, n.y, n.z);
  if (length <= 1e-8 || !Number.isFinite(length)) {
    return null;
  }

  const normal: Vec3 = {
    x: n.x / length,
    y: n.y / length,
    z: n.z / length,
  };

  return {
    point: { x: cx, y: cy, z: cz },
    normal,
  };
}

/**
 * Computes an orthonormal basis (tangent, bitangent, normal) for a face given
 * its normal vector.
 *
 * The tangent and bitangent lie in the plane and are orthogonal to each other
 * and to the normal. The exact orientation within the plane is arbitrary but
 * stable for a given normal.
 */
export function computeFaceBasisFromNormal(normal: Vec3): FaceBasis | null {
  const length = Math.hypot(normal.x, normal.y, normal.z);
  if (length <= 1e-8 || !Number.isFinite(length)) {
    return null;
  }

  const nx = normal.x / length;
  const ny = normal.y / length;
  const nz = normal.z / length;

  // Choose a reference axis that is not parallel to the normal.
  const up: Vec3 =
    Math.abs(ny) < 0.999 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };

  // tangent = normalize(up × normal)
  let tx = up.y * nz - up.z * ny;
  let ty = up.z * nx - up.x * nz;
  let tz = up.x * ny - up.y * nx;

  const tLength = Math.hypot(tx, ty, tz);
  if (tLength <= 1e-8 || !Number.isFinite(tLength)) {
    return null;
  }

  tx /= tLength;
  ty /= tLength;
  tz /= tLength;

  // bitangent = normal × tangent
  const bx = ny * tz - nz * ty;
  const by = nz * tx - nx * tz;
  const bz = nx * ty - ny * tx;

  return {
    normal: { x: nx, y: ny, z: nz },
    tangent: { x: tx, y: ty, z: tz },
    bitangent: { x: bx, y: by, z: bz },
  };
}

interface EigenDecomposition {
  eigenvalues: [number, number, number];
  eigenvectors: [Vec3, Vec3, Vec3];
}

/**
 * Computes the eigenvalues and eigenvectors of a real symmetric 3x3 matrix
 * using a small fixed-iteration Jacobi algorithm.
 *
 * The matrix is specified by its unique entries:
 *
 * [ m00 m01 m02 ]
 * [ m01 m11 m12 ]
 * [ m02 m12 m22 ]
 */
function eigenDecompositionSymmetric3x3(
  m00: number,
  m01: number,
  m02: number,
  m11: number,
  m12: number,
  m22: number,
): EigenDecomposition | null {
  // Initialize matrix and eigenvector accumulator.
  const a = [
    [m00, m01, m02],
    [m01, m11, m12],
    [m02, m12, m22],
  ];

  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  const maxIterations = 32;
  const epsilon = 1e-10;

  for (let iter = 0; iter < maxIterations; iter += 1) {
    // Find largest off-diagonal element.
    let p = 0;
    let q = 1;
    let max = Math.abs(a[p][q]);

    const a02 = Math.abs(a[0][2]);
    if (a02 > max) {
      max = a02;
      p = 0;
      q = 2;
    }

    const a12 = Math.abs(a[1][2]);
    if (a12 > max) {
      max = a12;
      p = 1;
      q = 2;
    }

    if (max < epsilon) {
      break;
    }

    const app = a[p][p];
    const aqq = a[q][q];
    const apq = a[p][q];

    if (!Number.isFinite(app) || !Number.isFinite(aqq) || !Number.isFinite(apq)) {
      return null;
    }

    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    // Apply rotation to matrix A: A' = J^T * A * J
    for (let i = 0; i < 3; i += 1) {
      const aip = a[i][p];
      const aiq = a[i][q];
      a[i][p] = c * aip - s * aiq;
      a[i][q] = s * aip + c * aiq;
    }
    for (let i = 0; i < 3; i += 1) {
      const api = a[p][i];
      const aqi = a[q][i];
      a[p][i] = c * api - s * aqi;
      a[q][i] = s * api + c * aqi;
    }

    // Accumulate eigenvectors: V' = V * J
    for (let i = 0; i < 3; i += 1) {
      const vip = v[i][p];
      const viq = v[i][q];
      v[i][p] = c * vip - s * viq;
      v[i][q] = s * vip + c * viq;
    }
  }

  const eigenvalues: [number, number, number] = [
    a[0][0],
    a[1][1],
    a[2][2],
  ];

  const eigenvectors: [Vec3, Vec3, Vec3] = [
    { x: v[0][0], y: v[1][0], z: v[2][0] },
    { x: v[0][1], y: v[1][1], z: v[2][1] },
    { x: v[0][2], y: v[1][2], z: v[2][2] },
  ];

  return { eigenvalues, eigenvectors };
}

