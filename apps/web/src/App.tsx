import { useCallback, useRef, useState } from "react";
import { Viewport3D, type Viewport3DHandle } from "./Viewport3D";
import { PartsPanel } from "./PartsPanel";
import type { Part, PartTransformUpdate } from "./parts";
import { loadStlFromFile } from "./stlLoader";
import "./styles.css";

export function App() {
  const [parts, setParts] = useState<Part[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const viewportRef = useRef<Viewport3DHandle | null>(null);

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

  const handleChangePartTransform = useCallback(
    (partId: string, update: PartTransformUpdate) => {
      setParts((current) =>
        current.map((part) => {
          if (part.id !== partId) {
            return part;
          }
          return {
            ...part,
            position: {
              ...part.position,
              ...(update.position ?? {}),
            },
            rotation: {
              ...part.rotation,
              ...(update.rotation ?? {}),
            },
          };
        }),
      );
    },
    [],
  );

  const handleFrameSelectedPart = useCallback(() => {
    if (!selectedPartId) {
      return;
    }
    if (viewportRef.current) {
      viewportRef.current.frameSelectedPart();
    }
  }, [selectedPartId]);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-title">
          <h1>STL Joint Assembler</h1>
          <span className="app-header-subtitle">
            Import STLs, adjust transforms, and inspect parts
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
          <button
            type="button"
            className="secondary-button"
            onClick={handleFrameSelectedPart}
            disabled={!selectedPartId}
          >
            Frame selected part
          </button>
        </div>
      </header>
      <div className="app-body">
        <aside className="app-sidebar">
          <PartsPanel
            parts={parts}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            onChangePartTransform={handleChangePartTransform}
          />
        </aside>
        <main className="app-main">
          <Viewport3D
            ref={viewportRef}
            parts={parts}
            selectedPartId={selectedPartId}
          />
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
