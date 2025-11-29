# ADR – Scaffold Web App with Three.js Viewport

## ADR 1 – Use React + Vite for the First Web App

**Context**

The product spec calls for a browser-based UI with a 3D viewport and multiple
panels. We need a practical way to build that UI quickly while keeping options
open for future complexity.

**Options Considered**

1. **React + Vite (TypeScript)**
   - Pros: Popular, fast dev server, good DX, easy integration with Three.js.
   - Cons: Adds another tool (Vite) alongside Bun; some configuration overlap.

2. **React + custom Bun-based dev setup**
   - Pros: Fewer moving parts; everything runs directly via Bun.
   - Cons: More custom wiring for HMR, bundling, and JSX/TSX handling.

3. **Non-React frameworks (e.g., Svelte, Vue)**
   - Pros: Some may provide simpler reactivity or smaller bundles.
   - Cons: Diverges from the React assumption in the spec; less aligned with
     typical Three.js examples and ecosystem.

**Decision**

Use **React + Vite with TypeScript** for the first web app under `apps/web`,
while continuing to run scripts via Bun.

**Consequences**

- We gain a well-understood, batteries-included development environment with
  fast reloads and good TypeScript support.
- Future efforts can layer on routing, state management, and testing using
  the Vite ecosystem.
- If Vite proves problematic, we can refactor to a different setup in a later
  effort, but the React component structure should remain largely reusable.

## ADR 2 – Minimal Styling and Layout in Initial Scaffold

**Context**

This effort’s goal is to stand up a working viewport and shell, not to define
final visual styling or layout systems.

**Options Considered**

1. **Introduce a full styling system now (e.g., Tailwind, CSS-in-JS)**
   - Pros: Establishes conventions early.
   - Cons: Adds complexity and decisions that may need revisiting once more
     concrete UI requirements emerge.

2. **Use minimal CSS (e.g., a single stylesheet or CSS modules)**
   - Pros: Simple; enough to make the viewport usable.
   - Cons: Will likely require refactoring when UI complexity grows.

**Decision**

Use **minimal, conventional CSS** (e.g., a small stylesheet or basic modules)
to size the viewport and basic layout, deferring any larger styling framework
decisions to later efforts.

**Consequences**

- The UI will be functional but visually basic.
- A future effort can introduce a more opinionated styling solution without
  being constrained by early choices in this scaffold.

