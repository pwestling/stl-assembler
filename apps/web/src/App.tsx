import { useCallback, useEffect, useRef, useState } from "react";
import { Viewport3D, type Viewport3DHandle } from "./Viewport3D";
import { PartsPanel } from "./PartsPanel";
import { JointsPanel } from "./JointsPanel";
import type {
  Connector,
  ConnectorSphere,
  ConnectorSocket,
  Part,
  PartTransformUpdate,
  Joint,
} from "./parts";
import {
  loadProject as loadPersistedProject,
  saveProject as saveProjectSnapshot,
  type ProjectState,
} from "./projectPersistence";
import { applyJointToParts } from "./services/jointCalculations";
import { applyPartTransform } from "./services/transformUtilities";
import { handleFileInputChange as processFileInput } from "./services/fileLoadingService";
import "./styles.css";

export function App() {
  const [parts, setParts] = useState<Part[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] =
    useState<string | null>(null);
  const [joints, setJoints] = useState<Joint[]>([]);
  const [isAddingBallConnector, setIsAddingBallConnector] =
    useState(false);
  const [isAddingSocketConnector, setIsAddingSocketConnector] =
    useState(false);
  const [isAddingFaceConnector, setIsAddingFaceConnector] =
    useState(false);
  const [jointApplicationVersion, setJointApplicationVersion] =
    useState(0);
  const [facePlaneMaxAngleDeg, setFacePlaneMaxAngleDeg] =
    useState(7.5);
  const viewportRef = useRef<Viewport3DHandle | null>(null);
  const partStlBuffersRef = useRef<Map<string, ArrayBuffer>>(
    new Map(),
  );

  const handleFileInputChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const result = await processFileInput(event);
      if (!result) {
        return;
      }

      // Store STL buffers
      for (const [partId, buffer] of result.stlBuffers) {
        partStlBuffersRef.current.set(partId, buffer);
      }

      // Log any errors
      for (const error of result.errors) {
        // eslint-disable-next-line no-console
        console.error("Failed to load STL file", error.fileName, error.error);
      }

      setParts((current) => {
        const nextParts = [...current, ...result.loadedParts];
        if (!selectedPartId && nextParts.length > 0 && result.loadedParts.length > 0) {
          setSelectedPartId(result.loadedParts[result.loadedParts.length - 1].id);
        }
        return nextParts;
      });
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
          return applyPartTransform(part, update, selectedConnectorId);
        }),
      );
    },
    [selectedConnectorId],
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
    setIsAddingFaceConnector(false);
  }, [selectedPartId]);

  const handleToggleAddSocketConnector = useCallback(() => {
    if (!selectedPartId) {
      return;
    }
    setIsAddingSocketConnector((current) => !current);
    setIsAddingBallConnector(false);
    setIsAddingFaceConnector(false);
  }, [selectedPartId]);

  const handleToggleAddFaceConnector = useCallback(() => {
    if (!selectedPartId) {
      return;
    }
    setIsAddingFaceConnector((current) => !current);
    setIsAddingBallConnector(false);
    setIsAddingSocketConnector(false);
  }, [selectedPartId]);

  const handleCreateBallConnector = useCallback(
    (options: { partId: string; sphere: ConnectorSphere }) => {
      console.log('Creating ball connector:', options);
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

          console.log('Added ball connector to part:', {
            partId: part.id,
            connectorId: newConnector.id,
            sphere: newConnector.sphere
          });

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
      console.log('Creating socket connector:', options);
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

          console.log('Added socket connector to part:', {
            partId: part.id,
            connectorId: newConnector.id,
            socket: newConnector.socket
          });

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

  const handleCreateFaceConnector = useCallback(
    (options: {
      partId: string;
      plane: {
        point: { x: number; y: number; z: number };
        normal: { x: number; y: number; z: number };
      };
      boundarySamples: { x: number; y: number; z: number }[];
    }) => {
      console.log('Creating face connector:', {
        partId: options.partId,
        plane: options.plane,
        sampleCount: options.boundarySamples.length
      });
      setParts((current) =>
        current.map((part) => {
          if (part.id !== options.partId) {
            return part;
          }

          const existingConnectors = part.connectors ?? [];
          const existingFaces = existingConnectors.filter(
            (connector) => connector.type === "face",
          );

          const newConnector: Connector = {
            id: createConnectorId(),
            partId: options.partId,
            type: "face",
            label: `Face ${existingFaces.length + 1}`,
            plane: options.plane,
            boundarySamples: options.boundarySamples,
          };

          console.log('Added face connector to part:', {
            partId: part.id,
            connectorId: newConnector.id,
            plane: newConnector.plane,
            boundarySamples: newConnector.boundarySamples.length
          });

          return {
            ...part,
            connectors: [...existingConnectors, newConnector],
          };
        }),
      );
      setIsAddingFaceConnector(false);
    },
    [],
  );

  const handleCreateJoint = useCallback(
    (options: { ballConnectorId: string; socketConnectorId: string }) => {
      console.log('Creating/updating ball-socket joint:', options);
      setJoints((current) => {
        const nextJoint: Joint = {
          id: createJointId(),
          type: "ball-socket",
          ballConnectorId: options.ballConnectorId,
          socketConnectorId: options.socketConnectorId,
          offset: 0,
          twistDeg: 0,
        };
        if (current.length === 0) {
          console.log('Created new ball-socket joint:', nextJoint);
          return [nextJoint];
        }
        const [firstJoint] = current;
        if (firstJoint.type !== "ball-socket") {
          console.log('Replaced existing non-ball-socket joint with new ball-socket joint');
          return [nextJoint, ...current.slice(1)];
        }
        const updatedFirst: Joint = {
          ...firstJoint,
          ballConnectorId: options.ballConnectorId,
          socketConnectorId: options.socketConnectorId,
          offset: 0,
          twistDeg: 0,
        };
        console.log('Updated existing ball-socket joint:', updatedFirst);
        return [updatedFirst, ...current.slice(1)];
      });
    },
    [],
  );

  const handleChangeJointOffset = useCallback(
    (jointId: string, offset: number) => {
      setJoints((current) =>
        current.map((joint) =>
          joint.id === jointId ? { ...joint, offset } : joint,
        ),
      );
    },
    [],
  );

  const handleDeleteJoint = useCallback((jointId: string) => {
    setJoints((current) => current.filter((joint) => joint.id !== jointId));
  }, []);

  const handleCreateFaceJoint = useCallback(
    (options: { faceAConnectorId: string; faceBConnectorId: string }) => {
      console.log('Creating/updating face-face joint:', options);
      setJoints((current) => {
        const nextJoint: Joint = {
          id: createJointId(),
          type: "face-face",
          faceAConnectorId: options.faceAConnectorId,
          faceBConnectorId: options.faceBConnectorId,
          offset: 0,
          slideX: 0,
          slideY: 0,
          twistDeg: 0,
        };
        if (current.length === 0) {
          console.log('Created new face-face joint:', nextJoint);
          return [nextJoint];
        }
        const [firstJoint] = current;
        if (firstJoint.type !== "face-face") {
          console.log('Replaced existing non-face-face joint with new face-face joint');
          return [nextJoint, ...current.slice(1)];
        }
        const updatedFirst: Joint = {
          ...firstJoint,
          faceAConnectorId: options.faceAConnectorId,
          faceBConnectorId: options.faceBConnectorId,
        };
        console.log('Updated existing face-face joint:', updatedFirst);
        return [updatedFirst, ...current.slice(1)];
      });
    },
    [],
  );

  const handleChangeFaceJointParams = useCallback(
    (
      jointId: string,
      params: {
        offset?: number;
        slideX?: number;
        slideY?: number;
        twistDeg?: number;
      },
    ) => {
      setJoints((current) =>
        current.map((joint) => {
          if (joint.id !== jointId || joint.type !== "face-face") {
            return joint;
          }
          return {
            ...joint,
            offset: params.offset ?? joint.offset,
            slideX: params.slideX ?? joint.slideX,
            slideY: params.slideY ?? joint.slideY,
            twistDeg: params.twistDeg ?? joint.twistDeg,
          };
        }),
      );
    },
    [],
  );

  const handleSnapActiveJoint = useCallback(() => {
    console.log('Snap active joint triggered');
    setJointApplicationVersion((current) => {
      const newVersion = current + 1;
      console.log('Joint application version incremented to:', newVersion);
      return newVersion;
    });
  }, []);

  const handleClearProject = useCallback(() => {
    const emptyBuffers = new Map<string, ArrayBuffer>();
    const emptyState: ProjectState = {
      parts: [],
      joints: [],
      selectedPartId: null,
      selectedConnectorId: null,
    };

    partStlBuffersRef.current = emptyBuffers;
    setParts(emptyState.parts);
    setJoints(emptyState.joints);
    setSelectedPartId(emptyState.selectedPartId);
    setSelectedConnectorId(emptyState.selectedConnectorId);

    void saveProjectSnapshot({
      state: emptyState,
      partStlBuffers: emptyBuffers,
    });
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function hydrateFromPersistence() {
      try {
        const loaded = await loadPersistedProject();
        if (!loaded || isCancelled) {
          return;
        }
        partStlBuffersRef.current = loaded.partStlBuffers;
        setParts(loaded.parts);
        setJoints(loaded.joints);
        setSelectedPartId(loaded.selectedPartId);
        setSelectedConnectorId(loaded.selectedConnectorId);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to load persisted project", error);
      }
    }

    void hydrateFromPersistence();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const state: ProjectState = {
      parts,
      joints,
      selectedPartId,
      selectedConnectorId,
    };

    const timeoutId = window.setTimeout(() => {
      void saveProjectSnapshot({
        state,
        partStlBuffers: partStlBuffersRef.current,
      });
    }, 500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [parts, joints, selectedPartId, selectedConnectorId]);

  useEffect(() => {
    if (joints.length === 0) {
      console.log('No joints to apply');
      return;
    }

    const [activeJoint] = joints;
    if (!activeJoint) {
      console.log('No active joint found');
      return;
    }

    console.log('Applying joint due to version change:', {
      jointApplicationVersion,
      activeJoint
    });

    setParts((currentParts) =>
      applyJointToParts(currentParts, activeJoint),
    );
  }, [joints, jointApplicationVersion]);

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
          <button
            type="button"
            className="secondary-button"
            onClick={handleToggleAddFaceConnector}
            disabled={!selectedPartId}
          >
            {isAddingFaceConnector
              ? "Click face for connector…"
              : "Add face connector"}
          </button>
          <label className="joints-panel-select-label">
            Face angle tol (deg)
            <input
              type="number"
              className="joints-panel-offset-input"
              value={facePlaneMaxAngleDeg}
              onChange={(event) => {
                const nextValue = Number.parseFloat(
                  event.currentTarget.value,
                );
                if (!Number.isFinite(nextValue)) {
                  return;
                }
                setFacePlaneMaxAngleDeg(
                  Math.max(0, Math.min(45, nextValue)),
                );
              }}
            />
          </label>
          <button
            type="button"
            className="secondary-button"
            onClick={handleClearProject}
          >
            Clear project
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
          <JointsPanel
            parts={parts}
            joints={joints}
            selectedConnectorId={selectedConnectorId}
            onSelectConnector={setSelectedConnectorId}
            onCreateJoint={handleCreateJoint}
            onCreateFaceJoint={handleCreateFaceJoint}
            onChangeJointOffset={handleChangeJointOffset}
            onChangeFaceJointParams={handleChangeFaceJointParams}
            onSnapActiveJoint={handleSnapActiveJoint}
            onDeleteJoint={handleDeleteJoint}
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
            isAddingFaceConnector={isAddingFaceConnector}
            onCreateFaceConnector={handleCreateFaceConnector}
            facePlaneMaxAngleDeg={facePlaneMaxAngleDeg}
          />
        </main>
      </div>
    </div>
  );
}

function createConnectorId(): string {
  return `connector-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createJointId(): string {
  return `joint-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}
