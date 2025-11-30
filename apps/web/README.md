# `apps/web` – STL Joint Assembler Web App

This application will host the browser-based UI for the STL Joint Assembler,
including the 3D viewport and all panels for parts, connectors, and joints.

## Current Status

The web app currently provides:

- A React + TypeScript + Vite setup with a Three.js-powered 3D viewport.
- STL import for one or more files, with a parts list and per-part triangle counts.
- Per-part transforms (position and rotation), plus a “Frame selected part” camera control.
- Ball and socket connector authoring with in-viewport sampling feedback and a connectors panel.
- A first-pass ball–socket joint model with a joints panel and snapping behavior.
- Automatic local persistence of the current project using browser storage (IndexedDB).

On reload, the app will attempt to restore:

- Imported parts and their transforms.
- Defined connectors.
- Joints and the current selection state.

There is currently a single implicit “current project” slot; explicit project export/import
and multi-project management are future work.

