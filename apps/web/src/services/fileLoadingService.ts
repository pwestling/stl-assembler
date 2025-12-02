import type { Part } from "../parts";
import { loadStlFromFile } from "../stlLoader";

/**
 * Creates a unique ID for a new part.
 */
export function createPartId(): string {
  return `part-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Result of loading STL files.
 */
export interface LoadStlFilesResult {
  loadedParts: Part[];
  stlBuffers: Map<string, ArrayBuffer>;
  errors: Array<{ fileName: string; error: Error }>;
}

/**
 * Loads multiple STL files and converts them to Part objects.
 * 
 * @param files Array of File objects to load
 * @returns Promise resolving to loaded parts, their STL buffers, and any errors
 */
export async function loadStlFiles(files: File[]): Promise<LoadStlFilesResult> {
  console.log(`Loading ${files.length} STL file(s):`, files.map(f => f.name));
  const loadedParts: Part[] = [];
  const stlBuffers = new Map<string, ArrayBuffer>();
  const errors: Array<{ fileName: string; error: Error }> = [];

  for (const file of files) {
    try {
      console.log(`Loading STL file: ${file.name} (${file.size} bytes)`);
      const loaded = await loadStlFromFile(file);
      const partId = createPartId();
      
      if (loaded.sourceBuffer) {
        stlBuffers.set(partId, loaded.sourceBuffer);
      }
      
      const part = {
        id: partId,
        name: file.name,
        geometry: loaded.geometry,
        triangleCount: loaded.triangleCount,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
      };
      loadedParts.push(part);
      console.log(`Successfully loaded ${file.name}:`, {
        partId: part.id,
        triangleCount: part.triangleCount,
        hasBuffer: !!loaded.sourceBuffer
      });
    } catch (error) {
      const errorObj = {
        fileName: file.name,
        error: error instanceof Error ? error : new Error(String(error)),
      };
      errors.push(errorObj);
      console.error(`Failed to load ${file.name}:`, errorObj.error);
    }
  }

  console.log(`File loading complete:`, {
    successCount: loadedParts.length,
    errorCount: errors.length,
    totalTriangles: loadedParts.reduce((sum, p) => sum + p.triangleCount, 0)
  });
  return { loadedParts, stlBuffers, errors };
}

/**
 * Processes a file input change event to load STL files.
 * 
 * @param event File input change event
 * @returns Promise resolving to load result or null if no files selected
 */
export async function handleFileInputChange(
  event: React.ChangeEvent<HTMLInputElement>,
): Promise<LoadStlFilesResult | null> {
  const fileList = event.target.files;
  if (!fileList || fileList.length === 0) {
    console.log('No files selected');
    return null;
  }

  const files = Array.from(fileList);
  console.log('File input change detected, processing files...');
  const result = await loadStlFiles(files);
  
  // Reset input to allow re-selecting the same file(s)
  event.target.value = "";
  console.log('File input reset');
  
  return result;
}