#!/usr/bin/env bun

import * as THREE from "three";
import { detectFaceRegion } from "../detectFaceRegion";

// Create a simple test mesh with two distinct planar regions
function createTestMesh(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  
  // Create vertices for a box-like shape with distinct faces
  const vertices = new Float32Array([
    // Bottom face (z = 0)
    0, 0, 0,    // 0
    10, 0, 0,   // 1
    10, 10, 0,  // 2
    0, 10, 0,   // 3
    
    // Top face (z = 10)
    0, 0, 10,   // 4
    10, 0, 10,  // 5
    10, 10, 10, // 6
    0, 10, 10,  // 7
    
    // Angled connecting face
    10, 0, 0,   // 8 (duplicate of 1)
    10, 10, 0,  // 9 (duplicate of 2)
    15, 10, 5,  // 10
    15, 0, 5,   // 11
  ]);
  
  // Define triangles
  const indices = new Uint32Array([
    // Bottom face (should be detected as one region)
    0, 1, 2,
    0, 2, 3,
    
    // Top face (should be detected as another region)
    4, 5, 6,
    4, 6, 7,
    
    // Side face (perpendicular to bottom)
    0, 4, 5,
    0, 5, 1,
    
    // Angled face (slightly off from perpendicular)
    8, 11, 10,
    8, 10, 9,
  ]);
  
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  
  return geometry;
}

// Create a mesh with coplanar triangles at various angles
function createAngledPlaneMesh(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  
  // Create a slightly curved surface to test angle threshold
  const vertices: number[] = [];
  const indices: number[] = [];
  
  const size = 5;
  const angleVariation = 3; // degrees
  
  // Create grid of vertices
  for (let i = 0; i <= size; i++) {
    for (let j = 0; j <= size; j++) {
      const x = i * 2;
      const y = j * 2;
      // Add slight curvature
      const z = Math.sin(i * 0.1) * Math.sin(j * 0.1) * angleVariation * 0.1;
      vertices.push(x, y, z);
    }
  }
  
  // Create triangles
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const v0 = i * (size + 1) + j;
      const v1 = v0 + 1;
      const v2 = (i + 1) * (size + 1) + j;
      const v3 = v2 + 1;
      
      indices.push(v0, v1, v2);
      indices.push(v1, v3, v2);
    }
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1));
  
  return geometry;
}

console.log("Testing face detection algorithm...\n");

// Test 1: Detect bottom face of box
{
  const geometry = createTestMesh();
  const result = detectFaceRegion(geometry, 0, 5); // Start from first triangle of bottom face
  
  console.log("Test 1: Detect bottom face");
  console.log(`  Expected triangles: 2 (indices 0, 1)`);
  console.log(`  Detected triangles: ${result?.triangleIndices.length || 0}`);
  console.log(`  Detected indices: ${result?.triangleIndices.join(', ') || 'none'}`);
  console.log(`  Plane normal: ${result?.plane.normal.toArray().map(n => n.toFixed(3)).join(', ') || 'none'}`);
  console.log(`  Expected normal: ~(0, 0, -1)`);
  console.log(`  Pass: ${result?.triangleIndices.length === 2}\n`);
}

// Test 2: Detect angled face
{
  const geometry = createTestMesh();
  const result = detectFaceRegion(geometry, 6, 5); // Start from angled face
  
  console.log("Test 2: Detect angled face");
  console.log(`  Expected triangles: 2 (indices 6, 7)`);
  console.log(`  Detected triangles: ${result?.triangleIndices.length || 0}`);
  console.log(`  Detected indices: ${result?.triangleIndices.join(', ') || 'none'}`);
  console.log(`  Boundary points: ${result?.boundaryPoints.length || 0}`);
  console.log(`  Pass: ${result?.triangleIndices.length === 2}\n`);
}

// Test 3: Angle threshold test
{
  const geometry = createAngledPlaneMesh();
  const result5deg = detectFaceRegion(geometry, 25, 5); // Center triangle, 5 degree threshold
  const result2deg = detectFaceRegion(geometry, 25, 2); // Same triangle, 2 degree threshold
  
  console.log("Test 3: Angle threshold comparison");
  console.log(`  5° threshold: ${result5deg?.triangleIndices.length || 0} triangles`);
  console.log(`  2° threshold: ${result2deg?.triangleIndices.length || 0} triangles`);
  console.log(`  5° threshold includes more: ${(result5deg?.triangleIndices.length || 0) > (result2deg?.triangleIndices.length || 0)}`);
  console.log(`  Pass: ${(result5deg?.triangleIndices.length || 0) >= (result2deg?.triangleIndices.length || 0)}\n`);
}

// Test 4: Boundary detection
{
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const result = detectFaceRegion(geometry, 0, 5); // Any face
  
  console.log("Test 4: Boundary detection on box face");
  console.log(`  Detected triangles: ${result?.triangleIndices.length || 0}`);
  console.log(`  Boundary points: ${result?.boundaryPoints.length || 0}`);
  console.log(`  Expected boundary: 4 points for a square face`);
  console.log(`  Pass: ${result?.boundaryPoints.length === 4}\n`);
}

// Test 5: Invalid input handling
{
  const geometry = createTestMesh();
  const result = detectFaceRegion(geometry, 999, 5); // Invalid triangle index
  
  console.log("Test 5: Invalid triangle index");
  console.log(`  Result is null: ${result === null}`);
  console.log(`  Pass: ${result === null}\n`);
}

console.log("All face detection tests completed!");