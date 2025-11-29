import { useState } from "react";
import { Viewport3D } from "./Viewport3D";
import type { Part } from "./parts";

export function App() {
  const [parts, setParts] = useState<Part[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);

  // Placeholders for future handlers; currently unused but establish app state.
  void setParts;
  void setSelectedPartId;

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>STL Joint Assembler</h1>
        <span className="app-header-subtitle">Viewport scaffold</span>
      </header>
      <div className="app-body">
        <aside className="app-sidebar">
          <h2>Panels</h2>
          <p>Future parts, connectors, and joints panels will appear here.</p>
        </aside>
        <main className="app-main">
          <Viewport3D />
        </main>
      </div>
    </div>
  );
}
