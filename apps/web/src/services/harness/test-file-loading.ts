#!/usr/bin/env bun

import { loadStlFiles, createPartId, handleFileInputChange } from "../fileLoadingService";

// Mock File object
class MockFile extends File {
  constructor(content: ArrayBuffer, name: string) {
    super([content], name, { type: "application/octet-stream" });
  }
}

// Create a simple STL binary file content
function createMockStlBinary(): ArrayBuffer {
  const buffer = new ArrayBuffer(84 + 50 * 1); // Header + 1 triangle
  const view = new DataView(buffer);
  
  // Skip header (80 bytes)
  // Set triangle count
  view.setUint32(80, 1, true); // 1 triangle
  
  // Triangle data starts at byte 84
  // Normal (12 bytes)
  view.setFloat32(84, 0, true);
  view.setFloat32(88, 0, true);
  view.setFloat32(92, 1, true);
  
  // Vertex 1
  view.setFloat32(96, 0, true);
  view.setFloat32(100, 0, true);
  view.setFloat32(104, 0, true);
  
  // Vertex 2
  view.setFloat32(108, 1, true);
  view.setFloat32(112, 0, true);
  view.setFloat32(116, 0, true);
  
  // Vertex 3
  view.setFloat32(120, 0, true);
  view.setFloat32(124, 1, true);
  view.setFloat32(128, 0, true);
  
  // Attribute byte count (2 bytes)
  view.setUint16(132, 0, true);
  
  return buffer;
}

// Test utilities
function createMockFileList(files: File[]): FileList {
  const fileList = {
    length: files.length,
    item: (index: number) => files[index] || null,
    [Symbol.iterator]: function* () {
      for (let i = 0; i < files.length; i++) {
        yield files[i];
      }
    },
  };
  
  // Add indexed access
  files.forEach((file, index) => {
    fileList[index] = file;
  });
  
  return fileList as unknown as FileList;
}

function createMockEvent(files: File[]): React.ChangeEvent<HTMLInputElement> {
  const target = {
    files: createMockFileList(files),
    value: "fake-path",
  };
  
  return {
    target: target as unknown as HTMLInputElement,
  } as React.ChangeEvent<HTMLInputElement>;
}

console.log("Testing file loading service...\n");

// Test 1: Create part ID
{
  const id1 = createPartId();
  const id2 = createPartId();
  
  console.log("Test 1: Create unique part IDs");
  console.log(`  ID 1: ${id1}`);
  console.log(`  ID 2: ${id2}`);
  console.log(`  IDs are unique: ${id1 !== id2}`);
  console.log(`  ID format correct: ${id1.startsWith("part-") && id2.startsWith("part-")}`);
  console.log(`  Pass: ${id1 !== id2 && id1.startsWith("part-") && id2.startsWith("part-")}\n`);
}

// Test 2: Load single STL file
{
  const mockStl = createMockStlBinary();
  const mockFile = new MockFile(mockStl, "test-part.stl");
  
  console.log("Test 2: Load single STL file");
  loadStlFiles([mockFile]).then((result) => {
    console.log(`  Loaded parts: ${result.loadedParts.length}`);
    console.log(`  Part name: ${result.loadedParts[0]?.name}`);
    console.log(`  Triangle count: ${result.loadedParts[0]?.triangleCount}`);
    console.log(`  Has STL buffer: ${result.stlBuffers.size === 1}`);
    console.log(`  No errors: ${result.errors.length === 0}`);
    console.log(`  Pass: ${
      result.loadedParts.length === 1 &&
      result.loadedParts[0].name === "test-part.stl" &&
      result.loadedParts[0].triangleCount === 1 &&
      result.stlBuffers.size === 1 &&
      result.errors.length === 0
    }\n`);
  }).catch((error) => {
    console.log(`  Error: ${error}`);
    console.log(`  Pass: false\n`);
  });
}

// Test 3: Load multiple STL files
{
  const mockStl1 = createMockStlBinary();
  const mockStl2 = createMockStlBinary();
  const mockFile1 = new MockFile(mockStl1, "part1.stl");
  const mockFile2 = new MockFile(mockStl2, "part2.stl");
  
  console.log("Test 3: Load multiple STL files");
  loadStlFiles([mockFile1, mockFile2]).then((result) => {
    console.log(`  Loaded parts: ${result.loadedParts.length}`);
    console.log(`  Part names: ${result.loadedParts.map(p => p.name).join(", ")}`);
    console.log(`  STL buffers: ${result.stlBuffers.size}`);
    console.log(`  All parts have unique IDs: ${
      new Set(result.loadedParts.map(p => p.id)).size === result.loadedParts.length
    }`);
    console.log(`  Pass: ${
      result.loadedParts.length === 2 &&
      result.stlBuffers.size === 2 &&
      new Set(result.loadedParts.map(p => p.id)).size === 2
    }\n`);
  }).catch((error) => {
    console.log(`  Error: ${error}`);
    console.log(`  Pass: false\n`);
  });
}

// Test 4: Handle file input change event
{
  const mockStl = createMockStlBinary();
  const mockFile = new MockFile(mockStl, "event-test.stl");
  const mockEvent = createMockEvent([mockFile]);
  let inputValueCleared = false;
  
  // Override the value setter to check if it's cleared
  Object.defineProperty(mockEvent.target, "value", {
    set: (value: string) => {
      inputValueCleared = value === "";
    },
    get: () => "fake-path",
  });
  
  console.log("Test 4: Handle file input change event");
  handleFileInputChange(mockEvent).then((result) => {
    console.log(`  Result received: ${result !== null}`);
    console.log(`  Loaded parts: ${result?.loadedParts.length || 0}`);
    console.log(`  Input value cleared: ${inputValueCleared}`);
    console.log(`  Pass: ${
      result !== null &&
      result.loadedParts.length === 1 &&
      inputValueCleared
    }\n`);
  }).catch((error) => {
    console.log(`  Error: ${error}`);
    console.log(`  Pass: false\n`);
  });
}

// Test 5: Handle empty file selection
{
  const mockEvent = createMockEvent([]);
  
  console.log("Test 5: Handle empty file selection");
  handleFileInputChange(mockEvent).then((result) => {
    console.log(`  Result is null: ${result === null}`);
    console.log(`  Pass: ${result === null}\n`);
  }).catch((error) => {
    console.log(`  Error: ${error}`);
    console.log(`  Pass: false\n`);
  });
}

// Test 6: Default part transforms
{
  const mockStl = createMockStlBinary();
  const mockFile = new MockFile(mockStl, "transform-test.stl");
  
  console.log("Test 6: Default part transforms");
  loadStlFiles([mockFile]).then((result) => {
    const part = result.loadedParts[0];
    console.log(`  Position: (${part.position.x}, ${part.position.y}, ${part.position.z})`);
    console.log(`  Rotation: (${part.rotation.x}, ${part.rotation.y}, ${part.rotation.z})`);
    console.log(`  Pass: ${
      part.position.x === 0 && part.position.y === 0 && part.position.z === 0 &&
      part.rotation.x === 0 && part.rotation.y === 0 && part.rotation.z === 0
    }\n`);
  }).catch((error) => {
    console.log(`  Error: ${error}`);
    console.log(`  Pass: false\n`);
  });
}

// Wait a bit for async tests to complete
setTimeout(() => {
  console.log("All file loading tests completed!");
}, 100);