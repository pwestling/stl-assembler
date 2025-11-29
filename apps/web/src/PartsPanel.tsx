import type { Part } from "./parts";

interface PartsPanelProps {
  parts: Part[];
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
}

export function PartsPanel({
  parts,
  selectedPartId,
  onSelectPart,
}: PartsPanelProps) {
  const hasParts = parts.length > 0;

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
    </div>
  );
}

