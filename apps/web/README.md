# `apps/web` – STL Joint Assembler Web App

This application will host the browser-based UI for the STL Joint Assembler,
including the 3D viewport and all panels for parts, connectors, and joints.

## Current Status

This scaffold provides:

- A React + TypeScript + Vite-style setup.
- A basic layout with:
  - Header.
  - Sidebar for future panels.
  - Main area reserved for the 3D viewport.

The next commits in this effort will:

- Integrate Three.js into a dedicated viewport component.
- Wire root-level scripts so you can run the app via Bun.

