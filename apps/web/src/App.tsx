import { useCallback, useRef, useState } from "react";
import { Viewport3D, type Viewport3DHandle } from "./Viewport3D";
import { PartsPanel } from "./PartsPanel";
import type {
  Connector,
  ConnectorSphere,
  ConnectorSocket,
  Part,
  PartTransformUpdate,
} from "./parts";
import { loadStlFromFile } from "./stlLoader";
import "./styles.css";

export function App() {
  const [parts, setParts] = useState<Part[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] =
    useState<string | null>(null);
  const [isAddingBallConnector, setIsAddingBallConnector] =
    useState(false);
  const [isAddingSocketConnector, setIsAddingSocketConnector] =
    useState(false);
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

  const handleSelectPart = useCallback((partId: string) => {
    setSelectedPartId(partId);
    setSelectedConnectorId(null);
  }, []);

  const handleToggleAddBallConnector = useCallback(() => {
    if (!selectedPartId) {
      return;
    }
    setIsAddingBallConnector((current) => !current);
    setIsAddingSocketConnector(false);
  }, [selectedPartId]);

  const handleToggleAddSocketConnector = useCallback(() => {
    if (!selectedPartId) {
      return;
    }
    setIsAddingSocketConnector((current) => !current);
    setIsAddingBallConnector(false);
  }, [selectedPartId]);

  const handleCreateBallConnector = useCallback(
    (options: { partId: string; sphere: ConnectorSphere }) => {
      setParts((current) =>
        current.map((part) => {
          if (part.id !== options.partId) {
            return part;
          }

          const existingConnectors = part.connectors ?? [];
          const newConnector: Connector = {
            id: createConnectorId(),
            partId: options.partId,
            type: "ball",
            label: `Ball ${existingConnectors.length + 1}`,
            sphere: options.sphere,
          };

          return {
            ...part,
            connectors: [...existingConnectors, newConnector],
          };
        }),
      );
      setIsAddingBallConnector(false);
    },
    [],
  );

  const handleCreateSocketConnector = useCallback(
    (options: { partId: string; socket: ConnectorSocket }) => {
      setParts((current) =>
        current.map((part) => {
          if (part.id !== options.partId) {
            return part;
          }

          const existingConnectors = part.connectors ?? [];
          const existingSockets = existingConnectors.filter(
            (connector) => connector.type === "socket",
          );

          const newConnector: Connector = {
            id: createConnectorId(),
            partId: options.partId,
            type: "socket",
            label: `Socket ${existingSockets.length + 1}`,
            socket: options.socket,
          };

          return {
            ...part,
            connectors: [...existingConnectors, newConnector],
          };
        }),
      );
      setIsAddingSocketConnector(false);
    },
    [],
  );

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
          <button
            type="button"
            className="secondary-button"
            onClick={handleToggleAddBallConnector}
            disabled={!selectedPartId}
          >
            {isAddingBallConnector
              ? "Click points for ball…"
              : "Add ball connector"}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={handleToggleAddSocketConnector}
            disabled={!selectedPartId}
          >
            {isAddingSocketConnector
              ? "Click points for socket…"
              : "Add socket connector"}
          </button>
        </div>
      </header>
      <div className="app-body">
        <aside className="app-sidebar">
          <PartsPanel
            parts={parts}
            selectedPartId={selectedPartId}
            onSelectPart={handleSelectPart}
            onChangePartTransform={handleChangePartTransform}
            selectedConnectorId={selectedConnectorId}
            onSelectConnector={setSelectedConnectorId}
            onDeleteConnector={(partId, connectorId) => {
              setParts((current) =>
                current.map((part) => {
                  if (part.id !== partId || !part.connectors) {
                    return part;
                  }
                  const nextConnectors = part.connectors.filter(
                    (connector) => connector.id !== connectorId,
                  );
                  return { ...part, connectors: nextConnectors };
                }),
              );
              setSelectedConnectorId((current) =>
                current === connectorId ? null : current,
              );
            }}
          />
        </aside>
        <main className="app-main">
          <Viewport3D
            ref={viewportRef}
            parts={parts}
            selectedPartId={selectedPartId}
            selectedConnectorId={selectedConnectorId}
            isAddingBallConnector={isAddingBallConnector}
            onCreateBallConnector={handleCreateBallConnector}
            isAddingSocketConnector={isAddingSocketConnector}
            onCreateSocketConnector={handleCreateSocketConnector}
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

function createConnectorId(): string {
  return `connector-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}
