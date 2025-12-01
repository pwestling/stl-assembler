import type { Joint, Part, BallConnector, SocketConnector } from "./parts";
import { isBallSocketJoint } from "./parts";

interface JointsPanelProps {
  parts: Part[];
  joints: Joint[];
  selectedConnectorId: string | null;
  onSelectConnector: (connectorId: string | null) => void;
  onCreateJoint: (options: {
    ballConnectorId: string;
    socketConnectorId: string;
  }) => void;
  onChangeJointOffset: (jointId: string, offset: number) => void;
  onDeleteJoint: (jointId: string) => void;
}

export function JointsPanel({
  parts,
  joints,
  selectedConnectorId,
  onSelectConnector,
  onCreateJoint,
  onChangeJointOffset,
  onDeleteJoint,
}: JointsPanelProps) {
  const ballConnectors: Array<{id: string, label: string}> = [];
  const socketConnectors: Array<{id: string, label: string}> = [];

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
      }
    }
  }

  let activeJoint: Joint | null = null;
  if (joints.length > 0) {
    [activeJoint] = joints;
  }

  function handleCreateJointClick() {
    if (!activeJoint) {
      if (ballConnectors.length === 0 || socketConnectors.length === 0) {
        return;
      }
      const ballConnectorId = ballConnectors[0]?.id;
      const socketConnectorId = socketConnectors[0]?.id;
      if (!ballConnectorId || !socketConnectorId) {
        return;
      }
      onCreateJoint({ ballConnectorId, socketConnectorId });
      return;
    }

    if (isBallSocketJoint(activeJoint)) {
      onCreateJoint({
        ballConnectorId: activeJoint.ballConnectorId,
        socketConnectorId: activeJoint.socketConnectorId,
      });
    }
  }

  if (ballConnectors.length === 0 || socketConnectors.length === 0) {
    return (
      <div className="joints-panel-root">
        <h3 className="joints-panel-title">Joints</h3>
        <p className="joints-panel-empty">
          Create at least one ball and one socket connector to enable joints.
        </p>
      </div>
    );
  }

  return (
    <div className="joints-panel-root">
      <h3 className="joints-panel-title">Joints</h3>
      <div className="joints-panel-section">
        <div className="joints-panel-section-label">Create joint</div>
        <div className="joints-panel-row">
          <div className="joints-panel-select-group">
            <label className="joints-panel-select-label">
              Ball
              <select
                className="joints-panel-select"
                value={
                  (activeJoint && isBallSocketJoint(activeJoint) ? activeJoint.ballConnectorId : null) ?? ballConnectors[0]?.id ?? ""
                }
                onChange={(event) => {
                  const nextId = event.currentTarget.value || null;
                  if (nextId) {
                    onCreateJoint({
                      ballConnectorId: nextId,
                      socketConnectorId:
                        (activeJoint && isBallSocketJoint(activeJoint) ? activeJoint.socketConnectorId : null) ??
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
                  (activeJoint && isBallSocketJoint(activeJoint) ? activeJoint.socketConnectorId : null) ??
                  socketConnectors[0]?.id ??
                  ""
                }
                onChange={(event) => {
                  const nextId = event.currentTarget.value || null;
                  if (nextId) {
                    onCreateJoint({
                      ballConnectorId:
                        (activeJoint && isBallSocketJoint(activeJoint) ? activeJoint.ballConnectorId : null) ??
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
            onClick={handleCreateJointClick}
            disabled={ballConnectors.length === 0 || socketConnectors.length === 0}
          >
            Snap ball to socket
          </button>
        </div>
      </div>
      {activeJoint && isBallSocketJoint(activeJoint) && (
        <div className="joints-panel-section">
          <div className="joints-panel-section-label">Active joint</div>
          <div className="joints-panel-row joints-panel-row-offset">
            <label className="joints-panel-offset-label">
              Offset (mm)
              <input
                type="number"
                className="joints-panel-offset-input"
                value={activeJoint.offset}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(
                    event.currentTarget.value,
                  );
                  if (!Number.isFinite(nextValue)) {
                    return;
                  }
                  onChangeJointOffset(activeJoint.id, nextValue);
                }}
              />
            </label>
            <button
              type="button"
              className="joints-panel-remove-button"
              onClick={() => onDeleteJoint(activeJoint.id)}
            >
              Remove joint
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

