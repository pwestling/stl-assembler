# ADR – STL Import and Part List

## Decision 1 – Where to Implement STL Loading

- **Context**
  - The app needs to load STL files selected by the user and display them in
    the Three.js viewport, while keeping the implementation maintainable and
    extensible for future features like persistence and validation.
- **Options Considered**
  - Implement STL parsing inline inside the viewport component.
  - Create a dedicated STL loader utility module that can be shared across
    components and future layers (e.g., persistence).
- **Decision**
  - Implement STL parsing in a dedicated utility module within `apps/web`,
    separate from React components and the Three.js viewport wiring.
- **Consequences**
  - The viewport and UI components stay focused on presentation and interaction
    logic.
  - The STL loader can evolve independently (e.g., to support ASCII STL or
    more robust validation) without tangling UI code.
  - Future efforts can reuse the loader for persistence and export-related
    validation.

