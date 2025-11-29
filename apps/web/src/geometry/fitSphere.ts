export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SphereFitResult {
  center: Vec3;
  radius: number;
}

export function fitSphereToPoints(
  points: Vec3[],
): SphereFitResult | null {
  if (points.length < 4) {
    return null;
  }

  const ata: number[][] = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const atb = [0, 0, 0, 0];

  for (const point of points) {
    const { x, y, z } = point;
    const row = [x, y, z, 1];
    const bi = -(x * x + y * y + z * z);

    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        ata[i][j] += row[i] * row[j];
      }
      atb[i] += row[i] * bi;
    }
  }

  const solution = solveLinearSystem4x4(ata, atb);
  if (!solution) {
    return null;
  }

  const [a, b, c, d] = solution;
  const center: Vec3 = {
    x: -a / 2,
    y: -b / 2,
    z: -c / 2,
  };

  const radiusSquared =
    center.x * center.x +
    center.y * center.y +
    center.z * center.z -
    d;

  if (radiusSquared <= 0) {
    return null;
  }

  const radius = Math.sqrt(radiusSquared);
  return { center, radius };
}

function solveLinearSystem4x4(
  a: number[][],
  b: number[],
): number[] | null {
  const n = 4;

  // Forward elimination with partial pivoting.
  for (let i = 0; i < n; i += 1) {
    let pivotRow = i;
    let pivotValue = Math.abs(a[i][i]);

    for (let row = i + 1; row < n; row += 1) {
      const candidate = Math.abs(a[row][i]);
      if (candidate > pivotValue) {
        pivotValue = candidate;
        pivotRow = row;
      }
    }

    if (pivotValue < 1e-12) {
      return null;
    }

    if (pivotRow !== i) {
      const tempRow = a[i];
      a[i] = a[pivotRow];
      a[pivotRow] = tempRow;

      const tempB = b[i];
      b[i] = b[pivotRow];
      b[pivotRow] = tempB;
    }

    for (let row = i + 1; row < n; row += 1) {
      const factor = a[row][i] / a[i][i];
      if (!Number.isFinite(factor)) {
        return null;
      }

      for (let col = i; col < n; col += 1) {
        a[row][col] -= factor * a[i][col];
      }
      b[row] -= factor * b[i];
    }
  }

  // Back substitution.
  const x = [0, 0, 0, 0];
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = b[i];
    for (let j = i + 1; j < n; j += 1) {
      sum -= a[i][j] * x[j];
    }

    const diag = a[i][i];
    if (Math.abs(diag) < 1e-12) {
      return null;
    }

    x[i] = sum / diag;
  }

  return x;
}

