import * as React from "react";
import type { Joint, Part, BallConnector, SocketConnector, FaceConnector } from "./parts";
import { isBallSocketJoint, isFaceFaceJoint, isFaceConnector, createBallSocketJoint, createFaceFaceJoint } from "./parts";

interface JointsPanelProps {
  parts: Part[];
  joints: Joint[];
  selectedConnectorId: string | null;
  onSelectConnector: (connectorId: string | null) => void;
  onCreateJoint: (joint: Joint) => void;
  onChangeJointOffset: (jointId: string, offset: number) => void;
  onChangeJointParameter: (jointId: string, parameter: string, value: number) => void;
  onDeleteJoint: (jointId: string) => void;
}

export function JointsPanel({
  parts,
  joints,
  selectedConnectorId,
  onSelectConnector,
  onCreateJoint,
  onChangeJointOffset,
  onChangeJointParameter,
  onDeleteJoint,
}: JointsPanelProps) {
  const ballConnectors: Array<{id: string, label: string}> = [];
  const socketConnectors: Array<{id: string, label: string}> = [];
  const faceConnectors: Array<{id: string, label: string}> = [];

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
      } else if (isFaceConnector(connector)) {
        faceConnectors.push({ id: connector.id, label });
      }
    }
  }

  let activeJoint: Joint | null = null;
  if (joints.length > 0) {
    [activeJoint] = joints;
  }

  // State for joint type selection
  const [selectedJointType, setSelectedJointType] = React.useState<"ball-socket" | "face-face">("ball-socket");
  const [selectedFaceA, setSelectedFaceA] = React.useState<string>("");
  const [selectedFaceB, setSelectedFaceB] = React.useState<string>("");

  function handleCreateJointClick() {
    if (selectedJointType === "ball-socket") {
      if (ballConnectors.length === 0 || socketConnectors.length === 0) {
        return;
      }
      const ballId = (activeJoint && isBallSocketJoint(activeJoint)) 
        ? activeJoint.ballConnectorId 
        : ballConnectors[0]?.id;
      const socketId = (activeJoint && isBallSocketJoint(activeJoint)) 
        ? activeJoint.socketConnectorId 
        : socketConnectors[0]?.id;
      
      if (!ballId || !socketId) return;
      
      onCreateJoint(createBallSocketJoint({
        id: createJointId(),
        ballConnectorId: ballId,
        socketConnectorId: socketId,
        offset: 0,
        twistDeg: 0,
      }));
    } else {
      const faceA = selectedFaceA || faceConnectors[0]?.id;
      const faceB = selectedFaceB || faceConnectors[1]?.id;
      
      if (!faceA || !faceB || faceA === faceB) return;
      
      onCreateJoint(createFaceFaceJoint({
        id: createJointId(),
        faceAConnectorId: faceA,
        faceBConnectorId: faceB,
        offsetNormal: 0,
        slideX: 0,
        slideY: 0,
        twistDeg: 0,
      }));
    }
  }

  function createJointId(): string {
    return `joint-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
  }

  const canCreateBallSocket = ballConnectors.length > 0 && socketConnectors.length > 0;
  const canCreateFaceFace = faceConnectors.length >= 2;
  const canCreateAnyJoint = canCreateBallSocket || canCreateFaceFace;

  if (!canCreateAnyJoint) {
    return (
      <div className="joints-panel-root">
        <h3 className="joints-panel-title">Joints</h3>
        <p className="joints-panel-empty">
          Create connectors to enable joints:
          <br />• Ball + Socket for ball-socket joints
          <br />• At least 2 Face connectors for face-face joints
        </p>
      </div>
    );
  }

  return (
    <div className="joints-panel-root">
      <h3 className="joints-panel-title">Joints</h3>
      <div className="joints-panel-section">
        <div className="joints-panel-section-label">Create joint</div>
        
        {/* Joint type selector */}
        <div className="joints-panel-row">
          <label className="joints-panel-select-label">
            Joint type
            <select
              className="joints-panel-select"
              value={selectedJointType}
              onChange={(e) => setSelectedJointType(e.currentTarget.value as "ball-socket" | "face-face")}
            >
              {canCreateBallSocket && (
                <option value="ball-socket">Ball-Socket</option>
              )}
              {canCreateFaceFace && (
                <option value="face-face">Face-Face</option>
              )}
            </select>
          </label>
        </div>

        {/* Connector selectors based on joint type */}
        {selectedJointType === "ball-socket" && canCreateBallSocket && (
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
                    const nextId = event.currentTarget.value;
                    if (nextId) {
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
                    const nextId = event.currentTarget.value;
                    if (nextId) {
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
            >
              Snap ball to socket
            </button>
          </div>
        )}

        {selectedJointType === "face-face" && canCreateFaceFace && (
          <div className="joints-panel-row">
            <div className="joints-panel-select-group">
              <label className="joints-panel-select-label">
                Face A
                <select
                  className="joints-panel-select"
                  value={selectedFaceA || faceConnectors[0]?.id || ""}
                  onChange={(event) => {
                    const nextId = event.currentTarget.value;
                    setSelectedFaceA(nextId);
                    if (nextId) {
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
                  value={selectedFaceB || faceConnectors[1]?.id || ""}
                  onChange={(event) => {
                    const nextId = event.currentTarget.value;
                    setSelectedFaceB(nextId);
                    if (nextId) {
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
              onClick={handleCreateJointClick}
              disabled={!selectedFaceA || !selectedFaceB || selectedFaceA === selectedFaceB}
            >
              Align faces
            </button>
          </div>
        )}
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
      {activeJoint && isFaceFaceJoint(activeJoint) && (
        <div className="joints-panel-section">
          <div className="joints-panel-section-label">Active face-face joint</div>
          <div className="joints-panel-row joints-panel-row-offset">
            <label className="joints-panel-offset-label">
              Gap (mm)
              <input
                type="number"
                className="joints-panel-offset-input"
                value={activeJoint.offsetNormal}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) return;
                  onChangeJointParameter(activeJoint.id, "offsetNormal", nextValue);
                }}
              />
            </label>
            <label className="joints-panel-offset-label">
              Slide X
              <input
                type="number"
                className="joints-panel-offset-input"
                value={activeJoint.slideX}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) return;
                  onChangeJointParameter(activeJoint.id, "slideX", nextValue);
                }}
              />
            </label>
          </div>
          <div className="joints-panel-row joints-panel-row-offset">
            <label className="joints-panel-offset-label">
              Slide Y
              <input
                type="number"
                className="joints-panel-offset-input"
                value={activeJoint.slideY}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) return;
                  onChangeJointParameter(activeJoint.id, "slideY", nextValue);
                }}
              />
            </label>
            <label className="joints-panel-offset-label">
              Twist (°)
              <input
                type="number"
                className="joints-panel-offset-input"
                value={activeJoint.twistDeg}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.currentTarget.value);
                  if (!Number.isFinite(nextValue)) return;
                  onChangeJointParameter(activeJoint.id, "twistDeg", nextValue);
                }}
              />
            </label>
          </div>
          <div className="joints-panel-row">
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

