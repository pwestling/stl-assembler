import type { Part, PartTransformUpdate } from "./parts";

interface PartsPanelProps {
  parts: Part[];
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
  onChangePartTransform: (partId: string, update: PartTransformUpdate) => void;
  selectedConnectorId: string | null;
  onSelectConnector: (connectorId: string | null) => void;
  onDeleteConnector: (partId: string, connectorId: string) => void;
}

export function PartsPanel({
  parts,
  selectedPartId,
  onSelectPart,
  onChangePartTransform,
  selectedConnectorId,
  onSelectConnector,
  onDeleteConnector,
}: PartsPanelProps) {
  const hasParts = parts.length > 0;
  const selectedPart =
    parts.find((part) => part.id === selectedPartId) ?? null;

  function handlePositionChange(
    axis: "x" | "y" | "z",
    rawValue: string,
  ): void {
    if (!selectedPart) {
      return;
    }

    const nextValue = Number.parseFloat(rawValue);
    if (!Number.isFinite(nextValue)) {
      return;
    }

    if (axis === "x") {
      onChangePartTransform(selectedPart.id, {
        position: { x: nextValue },
      });
    } else if (axis === "y") {
      onChangePartTransform(selectedPart.id, {
        position: { y: nextValue },
      });
    } else {
      onChangePartTransform(selectedPart.id, {
        position: { z: nextValue },
      });
    }
  }

  function handleRotationChange(
    axis: "x" | "y" | "z",
    rawValue: string,
  ): void {
    if (!selectedPart) {
      return;
    }

    const nextValue = Number.parseFloat(rawValue);
    if (!Number.isFinite(nextValue)) {
      return;
    }

    if (axis === "x") {
      onChangePartTransform(selectedPart.id, {
        rotation: { x: nextValue },
      });
    } else if (axis === "y") {
      onChangePartTransform(selectedPart.id, {
        rotation: { y: nextValue },
      });
    } else {
      onChangePartTransform(selectedPart.id, {
        rotation: { z: nextValue },
      });
    }
  }

  return (
    <div className="parts-panel-root">
      <h2 className="parts-panel-title">Parts</h2>
      {!hasParts ? (
        <p className="parts-panel-empty">
          Import one or more STL files to see parts listed here.
        </p>
      ) : (
        <ul className="parts-list">
          {parts.map((part) => {
            const isSelected = part.id === selectedPartId;
            return (
              <li key={part.id} className="parts-list-item">
                <button
                  type="button"
                  className={
                    isSelected
                      ? "parts-list-item-button parts-list-item-button-selected"
                      : "parts-list-item-button"
                  }
                  onClick={() => onSelectPart(part.id)}
                >
                  <span className="parts-list-item-name">{part.name}</span>
                  <span className="parts-list-item-meta">
                    {part.triangleCount} tris
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {selectedPart && (
        <>
          <div className="part-transform-panel">
            <h3 className="part-transform-title">Transform</h3>
            <div className="part-transform-group">
              <div className="part-transform-group-label">Position</div>
              <div className="part-transform-row">
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">X</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.position.x}
                    onChange={(event) =>
                      handlePositionChange("x", event.currentTarget.value)
                    }
                  />
                </label>
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">Y</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.position.y}
                    onChange={(event) =>
                      handlePositionChange("y", event.currentTarget.value)
                    }
                  />
                </label>
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">Z</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.position.z}
                    onChange={(event) =>
                      handlePositionChange("z", event.currentTarget.value)
                    }
                  />
                </label>
              </div>
            </div>
            <div className="part-transform-group">
              <div className="part-transform-group-label">Rotation (deg)</div>
              <div className="part-transform-row">
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">X</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.rotation.x}
                    onChange={(event) =>
                      handleRotationChange("x", event.currentTarget.value)
                    }
                  />
                </label>
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">Y</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.rotation.y}
                    onChange={(event) =>
                      handleRotationChange("y", event.currentTarget.value)
                    }
                  />
                </label>
                <label className="part-transform-field">
                  <span className="part-transform-axis-label">Z</span>
                  <input
                    type="number"
                    className="part-transform-input"
                    value={selectedPart.rotation.z}
                    onChange={(event) =>
                      handleRotationChange("z", event.currentTarget.value)
                    }
                  />
                </label>
              </div>
            </div>
          </div>
          <div className="part-connectors-panel">
            <h3 className="part-connectors-title">Connectors</h3>
            {(!selectedPart.connectors ||
              selectedPart.connectors.length === 0) && (
              <p className="part-connectors-empty">
                No connectors on this part yet.
              </p>
            )}
            {selectedPart.connectors &&
              selectedPart.connectors.length > 0 && (
                <ul className="part-connectors-list">
                  {selectedPart.connectors.map((connector) => {
                    const isConnectorSelected =
                      connector.id === selectedConnectorId;
                    return (
                      <li
                        key={connector.id}
                        className="part-connectors-list-item"
                      >
                        <div
                          className={
                            isConnectorSelected
                              ? "part-connectors-list-item-row part-connectors-list-item-row-selected"
                              : "part-connectors-list-item-row"
                          }
                          onClick={() =>
                            onSelectConnector(
                              isConnectorSelected ? null : connector.id,
                            )
                          }
                        >
                          <span className="part-connectors-list-item-label">
                            {connector.label}
                          </span>
                          <button
                            type="button"
                            className="part-connectors-delete-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onDeleteConnector(
                                selectedPart.id,
                                connector.id,
                              );
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
          </div>
        </>
      )}
    </div>
  );
}
