import type { Joint, Part } from "./parts";

interface JointsPanelProps {
  parts: Part[];
  joints: Joint[];
  selectedConnectorId: string | null;
  activeJointId: string | null;
  onSelectConnector: (connectorId: string | null) => void;
  onSelectJoint: (jointId: string | null) => void;
  onCreateJoint: (options: {
    ballConnectorId: string;
    socketConnectorId: string;
  }) => void;
  onCreateFaceJoint: (options: {
    faceAConnectorId: string;
    faceBConnectorId: string;
  }) => void;
  onChangeJointOffset: (jointId: string, offset: number) => void;
  onChangeFaceJointParams: (
    jointId: string,
    params: {
      offset?: number;
      slideX?: number;
      slideY?: number;
      twistDeg?: number;
    },
  ) => void;
  onSnapActiveJoint: () => void;
  onDeleteJoint: (jointId: string) => void;
}

export function JointsPanel({
  parts,
  joints,
  selectedConnectorId,
  activeJointId,
  onSelectConnector,
  onSelectJoint,
  onCreateJoint,
  onCreateFaceJoint,
  onChangeJointOffset,
  onChangeFaceJointParams,
  onSnapActiveJoint,
  onDeleteJoint,
}: JointsPanelProps) {
  const ballConnectors: { id: string; label: string }[] = [];
  const socketConnectors: { id: string; label: string }[] = [];
  const faceConnectors: { id: string; label: string }[] = [];

  for (const part of parts) {
    if (!part.connectors) {
      continue;
    }
    for (const connector of part.connectors) {
      const label = `${part.name}: ${connector.label}`;
      if (connector.type === "ball") {
        ballConnectors.push({ id: connector.id, label });
      } else if (connector.type === "socket") {
        socketConnectors.push({ id: connector.id, label });
      } else if (connector.type === "face") {
        faceConnectors.push({ id: connector.id, label });
      }
    }
  }

  const activeJoint =
    joints.find((joint) => joint.id === activeJointId) ?? null;

  const activeBallSocketJoint =
    (activeJoint && activeJoint.type === "ball-socket"
      ? activeJoint
      : joints.find((joint) => joint.type === "ball-socket") ?? null);
  const activeFaceJoint =
    (activeJoint && activeJoint.type === "face-face"
      ? activeJoint
      : joints.find((joint) => joint.type === "face-face") ?? null);

  const hasBallConnectors =
    ballConnectors.length > 0 && socketConnectors.length > 0;
  const hasFaceConnectors = faceConnectors.length > 1;

  function handleCreateBallJointClick() {
    if (!hasBallConnectors) {
      return;
    }

    if (!activeBallSocketJoint) {
      const ballConnectorId = ballConnectors[0]?.id;
      const socketConnectorId = socketConnectors[0]?.id;
      if (!ballConnectorId || !socketConnectorId) {
        return;
      }
      onCreateJoint({ ballConnectorId, socketConnectorId });
      onSnapActiveJoint();
      return;
    }

    onCreateJoint({
      ballConnectorId: activeBallSocketJoint.ballConnectorId,
      socketConnectorId: activeBallSocketJoint.socketConnectorId,
    });
    onSnapActiveJoint();
  }

  function handleCreateFaceJointClick() {
    if (!hasFaceConnectors) {
      return;
    }

    let faceAConnectorId =
      activeFaceJoint?.faceAConnectorId ?? faceConnectors[0]?.id ?? null;
    let faceBConnectorId =
      activeFaceJoint?.faceBConnectorId ??
      faceConnectors[1]?.id ??
      faceConnectors[0]?.id ??
      null;

    if (!faceAConnectorId || !faceBConnectorId) {
      return;
    }

    if (faceAConnectorId === faceBConnectorId) {
      const alternative = faceConnectors.find(
        (entry) => entry.id !== faceAConnectorId,
      );
      if (!alternative) {
        return;
      }
      faceBConnectorId = alternative.id;
    }

    onCreateFaceJoint({
      faceAConnectorId,
      faceBConnectorId,
    });
    onSnapActiveJoint();
  }

  return (
    <div className="joints-panel-root">
      <h3 className="joints-panel-title">Joints</h3>

      {/* Ball–socket joints */}
      <div className="joints-panel-section">
        <div className="joints-panel-section-label">Ball–socket joint</div>
        {!hasBallConnectors ? (
          <p className="joints-panel-empty">
            Create at least one ball and one socket connector to enable
            ball–socket joints.
          </p>
        ) : (
          <>
            <div className="joints-panel-row">
              <div className="joints-panel-select-group">
                <label className="joints-panel-select-label">
                  Ball
                  <select
                    className="joints-panel-select"
                    value={
                      activeBallSocketJoint?.ballConnectorId ??
                      ballConnectors[0]?.id ??
                      ""
                    }
                    onChange={(event) => {
                      const nextId = event.currentTarget.value || null;
                      if (nextId) {
                        onCreateJoint({
                          ballConnectorId: nextId,
                          socketConnectorId:
                            activeBallSocketJoint?.socketConnectorId ??
                            socketConnectors[0]?.id ??
                            "",
                        });
                        onSelectConnector(nextId);
                      }
                    }}
                  >
                    {ballConnectors.map((connector) => (
                      <option key={connector.id} value={connector.id}>
                        {connector.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="joints-panel-select-label">
                  Socket
                  <select
                    className="joints-panel-select"
                    value={
                      activeBallSocketJoint?.socketConnectorId ??
                      socketConnectors[0]?.id ??
                      ""
                    }
                    onChange={(event) => {
                      const nextId = event.currentTarget.value || null;
                      if (nextId) {
                        onCreateJoint({
                          ballConnectorId:
                            activeBallSocketJoint?.ballConnectorId ??
                            ballConnectors[0]?.id ??
                            "",
                          socketConnectorId: nextId,
                        });
                        onSelectConnector(nextId);
                      }
                    }}
                  >
                    {socketConnectors.map((connector) => (
                      <option key={connector.id} value={connector.id}>
                        {connector.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="secondary-button joints-panel-create-button"
                onClick={handleCreateBallJointClick}
                disabled={!hasBallConnectors}
              >
                Snap ball to socket
              </button>
            </div>
            {activeBallSocketJoint && (
              <div className="joints-panel-row joints-panel-row-offset">
                <label className="joints-panel-offset-label">
                  Offset (mm)
                  <input
                    type="number"
                    className="joints-panel-offset-input"
                    value={activeBallSocketJoint.offset}
                    onChange={(event) => {
                      const nextValue = Number.parseFloat(
                        event.currentTarget.value,
                      );
                      if (!Number.isFinite(nextValue)) {
                        return;
                      }
                      onChangeJointOffset(
                        activeBallSocketJoint.id,
                        nextValue,
                      );
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="joints-panel-remove-button"
                  onClick={() => onDeleteJoint(activeBallSocketJoint.id)}
                >
                  Remove joint
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Face–face joints */}
      <div className="joints-panel-section">
        <div className="joints-panel-section-label">Face–face joint</div>
        {!hasFaceConnectors ? (
          <p className="joints-panel-empty">
            Create face connectors on two parts to enable face–face joints.
          </p>
        ) : (
          <>
            <div className="joints-panel-row">
              <div className="joints-panel-select-group">
                <label className="joints-panel-select-label">
                  Face A
                  <select
                    className="joints-panel-select"
                    value={
                      activeFaceJoint?.faceAConnectorId ??
                      faceConnectors[0]?.id ??
                      ""
                    }
                    onChange={(event) => {
                      const nextId = event.currentTarget.value || null;
                      if (nextId && activeFaceJoint) {
                        onCreateFaceJoint({
                          faceAConnectorId: nextId,
                          faceBConnectorId:
                            activeFaceJoint.faceBConnectorId,
                        });
                        onSelectConnector(nextId);
                      } else if (nextId && !activeFaceJoint) {
                        const alternative =
                          faceConnectors.find(
                            (entry) => entry.id !== nextId,
                          ) ?? faceConnectors[0];
                        onCreateFaceJoint({
                          faceAConnectorId: nextId,
                          faceBConnectorId: alternative.id,
                        });
                        onSelectConnector(nextId);
                      }
                    }}
                  >
                    {faceConnectors.map((connector) => (
                      <option key={connector.id} value={connector.id}>
                        {connector.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="joints-panel-select-label">
                  Face B
                  <select
                    className="joints-panel-select"
                    value={
                      activeFaceJoint?.faceBConnectorId ??
                      faceConnectors[1]?.id ??
                      faceConnectors[0]?.id ??
                      ""
                    }
                    onChange={(event) => {
                      const nextId = event.currentTarget.value || null;
                      if (!nextId) {
                        return;
                      }
                      if (activeFaceJoint) {
                        onCreateFaceJoint({
                          faceAConnectorId:
                            activeFaceJoint.faceAConnectorId,
                          faceBConnectorId: nextId,
                        });
                        onSelectConnector(nextId);
                      } else {
                        const alternative =
                          faceConnectors.find(
                            (entry) => entry.id !== nextId,
                          ) ?? faceConnectors[0];
                        onCreateFaceJoint({
                          faceAConnectorId: alternative.id,
                          faceBConnectorId: nextId,
                        });
                        onSelectConnector(nextId);
                      }
                    }}
                  >
                    {faceConnectors.map((connector) => (
                      <option key={connector.id} value={connector.id}>
                        {connector.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="secondary-button joints-panel-create-button"
                onClick={handleCreateFaceJointClick}
                disabled={!hasFaceConnectors}
              >
                Snap face to face
              </button>
            </div>
            {activeFaceJoint && (
              <div className="joints-panel-row joints-panel-row-offset">
                <label className="joints-panel-offset-label">
                  Offset (mm)
                  <input
                    type="number"
                    className="joints-panel-offset-input"
                    value={activeFaceJoint.offset}
                    onChange={(event) => {
                      const nextValue = Number.parseFloat(
                        event.currentTarget.value,
                      );
                      if (!Number.isFinite(nextValue)) {
                        return;
                      }
                      onChangeFaceJointParams(activeFaceJoint.id, {
                        offset: nextValue,
                      });
                    }}
                  />
                </label>
                <label className="joints-panel-offset-label">
                  Slide X (mm)
                  <input
                    type="number"
                    className="joints-panel-offset-input"
                    value={activeFaceJoint.slideX}
                    onChange={(event) => {
                      const nextValue = Number.parseFloat(
                        event.currentTarget.value,
                      );
                      if (!Number.isFinite(nextValue)) {
                        return;
                      }
                      onChangeFaceJointParams(activeFaceJoint.id, {
                        slideX: nextValue,
                      });
                    }}
                  />
                </label>
                <label className="joints-panel-offset-label">
                  Slide Y (mm)
                  <input
                    type="number"
                    className="joints-panel-offset-input"
                    value={activeFaceJoint.slideY}
                    onChange={(event) => {
                      const nextValue = Number.parseFloat(
                        event.currentTarget.value,
                      );
                      if (!Number.isFinite(nextValue)) {
                        return;
                      }
                      onChangeFaceJointParams(activeFaceJoint.id, {
                        slideY: nextValue,
                      });
                    }}
                  />
                </label>
                <label className="joints-panel-offset-label">
                  Twist (deg)
                  <input
                    type="number"
                    className="joints-panel-offset-input"
                    value={activeFaceJoint.twistDeg}
                    onChange={(event) => {
                      const nextValue = Number.parseFloat(
                        event.currentTarget.value,
                      );
                      if (!Number.isFinite(nextValue)) {
                        return;
                      }
                      onChangeFaceJointParams(activeFaceJoint.id, {
                        twistDeg: nextValue,
                      });
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="joints-panel-remove-button"
                  onClick={() => onDeleteJoint(activeFaceJoint.id)}
                >
                  Remove face joint
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
