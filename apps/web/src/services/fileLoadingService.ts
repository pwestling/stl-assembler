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
  const loadedParts: Part[] = [];
  const stlBuffers = new Map<string, ArrayBuffer>();
  const errors: Array<{ fileName: string; error: Error }> = [];

  for (const file of files) {
    try {
      const loaded = await loadStlFromFile(file);
      const partId = createPartId();
      
      if (loaded.sourceBuffer) {
        stlBuffers.set(partId, loaded.sourceBuffer);
      }
      
      loadedParts.push({
        id: partId,
        name: file.name,
        geometry: loaded.geometry,
        triangleCount: loaded.triangleCount,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
      });
    } catch (error) {
      errors.push({
        fileName: file.name,
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }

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
    return null;
  }

  const files = Array.from(fileList);
  const result = await loadStlFiles(files);
  
  // Reset input to allow re-selecting the same file(s)
  event.target.value = "";
  
  return result;
}