import { useCallback, useState } from "react";
import { Viewport3D } from "./Viewport3D";
import { PartsPanel } from "./PartsPanel";
import type { Part } from "./parts";
import { loadStlFromFile } from "./stlLoader";
import "./styles.css";

export function App() {
  const [parts, setParts] = useState<Part[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);

  const handleFileInputChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const fileList = event.target.files;
      if (!fileList || fileList.length === 0) {
        return;
      }

      const files = Array.from(fileList);
      const loadedParts: Part[] = [];

      for (const file of files) {
        try {
          const loaded = await loadStlFromFile(file);
          loadedParts.push({
            id: createPartId(),
            name: file.name,
            geometry: loaded.geometry,
            triangleCount: loaded.triangleCount,
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
          });
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error("Failed to load STL file", file.name, error);
        }
      }

      setParts((current) => {
        const nextParts = [...current, ...loadedParts];
        if (!selectedPartId && nextParts.length > 0 && loadedParts.length > 0) {
          setSelectedPartId(loadedParts[loadedParts.length - 1].id);
        }
        return nextParts;
      });

      // Allow re-selecting the same file(s).
      event.target.value = "";
    },
    [selectedPartId],
  );

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-title">
          <h1>STL Joint Assembler</h1>
          <span className="app-header-subtitle">
            Import STLs and view parts
          </span>
        </div>
        <div className="app-header-actions">
          <label className="file-input-button">
            <span>Import STL files…</span>
            <input
              type="file"
              accept=".stl"
              multiple
              onChange={handleFileInputChange}
            />
          </label>
        </div>
      </header>
      <div className="app-body">
        <aside className="app-sidebar">
          <PartsPanel
            parts={parts}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
          />
        </aside>
        <main className="app-main">
          <Viewport3D parts={parts} selectedPartId={selectedPartId} />
        </main>
      </div>
    </div>
  );
}

function createPartId(): string {
  return `part-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}
