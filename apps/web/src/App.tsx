import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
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
import { loadStlFromFile } from "./stlLoader";
import {
  loadProject as loadPersistedProject,
  saveProject as saveProjectSnapshot,
  type ProjectState,
} from "./projectPersistence";
import "./styles.css";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function applyJointToParts(parts: Part[], joint: Joint): Part[] {
  const nextParts = [...parts];

  let ballConnector: Connector | null = null;
  let socketConnector: Connector | null = null;
  let ballPart: Part | null = null;
  let socketPart: Part | null = null;

  for (const part of parts) {
    if (!part.connectors || part.connectors.length === 0) {
      continue;
    }
    for (const connector of part.connectors) {
      if (connector.id === joint.ballConnectorId && connector.type === "ball") {
        ballConnector = connector;
        ballPart = part;
      } else if (
        connector.id === joint.socketConnectorId &&
        connector.type === "socket"
      ) {
        socketConnector = connector;
        socketPart = part;
      }
    }
  }

  if (!ballConnector || !socketConnector || !ballPart || !socketPart) {
    return parts;
  }

  const ballPosition = ballPart.position;
  const ballRotation = ballPart.rotation;
  const socketPosition = socketPart.position;
  const socketRotation = socketPart.rotation;

  const ballEuler = new THREE.Euler(
    degreesToRadians(ballRotation.x),
    degreesToRadians(ballRotation.y),
    degreesToRadians(ballRotation.z),
    "XYZ",
  );

  const socketEuler = new THREE.Euler(
    degreesToRadians(socketRotation.x),
    degreesToRadians(socketRotation.y),
    degreesToRadians(socketRotation.z),
    "XYZ",
  );

  const socketCenterLocal = new THREE.Vector3(
    socketConnector.socket.center.x,
    socketConnector.socket.center.y,
    socketConnector.socket.center.z,
  );
  const socketAxisLocal = new THREE.Vector3(
    socketConnector.socket.axis.x,
    socketConnector.socket.axis.y,
    socketConnector.socket.axis.z,
  );

  const socketPositionVec = new THREE.Vector3(
    socketPosition.x,
    socketPosition.y,
    socketPosition.z,
  );

  const socketCenterWorld = socketCenterLocal
    .clone()
    .applyEuler(socketEuler)
    .add(socketPositionVec);

  const socketAxisWorld = socketAxisLocal
    .clone()
    .applyEuler(socketEuler)
    .normalize();

  if (!Number.isFinite(socketAxisWorld.x)) {
    return parts;
  }

  const ballCenterLocal = new THREE.Vector3(
    ballConnector.sphere.center.x,
    ballConnector.sphere.center.y,
    ballConnector.sphere.center.z,
  );

  const ballCenterRotated = ballCenterLocal
    .clone()
    .applyEuler(ballEuler);

  const targetCenterWorld = socketCenterWorld
    .clone()
    .add(socketAxisWorld.clone().multiplyScalar(joint.offset));

  const newBallPosition = targetCenterWorld.sub(ballCenterRotated);

  return nextParts.map((part) => {
    if (part.id !== ballPart?.id) {
      return part;
    }
    return {
      ...part,
      position: {
        x: newBallPosition.x,
        y: newBallPosition.y,
        z: newBallPosition.z,
      },
    };
  });
}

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
  const viewportRef = useRef<Viewport3DHandle | null>(null);
  const partStlBuffersRef = useRef<Map<string, ArrayBuffer>>(
    new Map(),
  );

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
          const partId = createPartId();
          if (loaded.sourceBuffer) {
            partStlBuffersRef.current.set(partId, loaded.sourceBuffer);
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

          const nextPosition = {
            ...part.position,
            ...(update.position ?? {}),
          };

          const nextRotation = {
            ...part.rotation,
            ...(update.rotation ?? {}),
          };

          // If there is no rotation update, fall back to simple transform application.
          if (!update.rotation) {
            return {
              ...part,
              position: nextPosition,
              rotation: nextRotation,
            };
          }

          // When a part has one or more ball connectors, rotate around a ball center:
          // - Use the selected connector if it is a ball on this part.
          // - Otherwise, use the first ball connector on this part.
          const connectors = part.connectors;
          if (!connectors || connectors.length === 0) {
            return {
              ...part,
              position: nextPosition,
              rotation: nextRotation,
            };
          }

          const ballConnectors = connectors.filter(
            (connector) => connector.type === "ball",
          );

          if (ballConnectors.length === 0) {
            return {
              ...part,
              position: nextPosition,
              rotation: nextRotation,
            };
          }

          let pivotBall = ballConnectors[0];
          if (selectedConnectorId) {
            const selectedBall = ballConnectors.find(
              (connector) => connector.id === selectedConnectorId,
            );
            if (selectedBall) {
              pivotBall = selectedBall;
            }
          }

          const pivotLocal = new THREE.Vector3(
            pivotBall.sphere.center.x,
            pivotBall.sphere.center.y,
            pivotBall.sphere.center.z,
          );

          const prevEuler = new THREE.Euler(
            degreesToRadians(part.rotation.x),
            degreesToRadians(part.rotation.y),
            degreesToRadians(part.rotation.z),
            "XYZ",
          );

          const nextEuler = new THREE.Euler(
            degreesToRadians(nextRotation.x),
            degreesToRadians(nextRotation.y),
            degreesToRadians(nextRotation.z),
            "XYZ",
          );

          const prevPositionVec = new THREE.Vector3(
            part.position.x,
            part.position.y,
            part.position.z,
          );

          const worldPivotBefore = pivotLocal
            .clone()
            .applyEuler(prevEuler)
            .add(prevPositionVec);

          const pivotRotatedAfter = pivotLocal
            .clone()
            .applyEuler(nextEuler);

          const nextPositionVec = worldPivotBefore
            .clone()
            .sub(pivotRotatedAfter);

          return {
            ...part,
            position: {
              x: nextPositionVec.x,
              y: nextPositionVec.y,
              z: nextPositionVec.z,
            },
            rotation: nextRotation,
          };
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

  const handleCreateJoint = useCallback(
    (options: { ballConnectorId: string; socketConnectorId: string }) => {
      setJoints((current) => {
        const nextJoint: Joint = {
          id: createJointId(),
          ballConnectorId: options.ballConnectorId,
          socketConnectorId: options.socketConnectorId,
          offset: 0,
          twistDeg: 0,
        };
        if (current.length === 0) {
          return [nextJoint];
        }
        const [firstJoint] = current;
        const updatedFirst: Joint = {
          ...firstJoint,
          ballConnectorId: options.ballConnectorId,
          socketConnectorId: options.socketConnectorId,
          offset: 0,
          twistDeg: 0,
        };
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
      return;
    }

    const [activeJoint] = joints;
    if (!activeJoint) {
      return;
    }

    setParts((currentParts) =>
      applyJointToParts(currentParts, activeJoint),
    );
  }, [joints]);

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
          <JointsPanel
            parts={parts}
            joints={joints}
            selectedConnectorId={selectedConnectorId}
            onSelectConnector={setSelectedConnectorId}
            onCreateJoint={handleCreateJoint}
            onChangeJointOffset={handleChangeJointOffset}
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

function createJointId(): string {
  return `joint-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}
