# Scaffold Web App with Three.js Viewport

## Problem Statement

The repository currently has only a tooling scaffold and a minimal Bun starter
script. To begin implementing the STL Joint Assembler product, we need a real
browser application that can host the 3D viewport and future UI panels.

This effort will create the first web app under `apps/`, with React and
Three.js wired together to render an empty 3D viewport and basic layout shell.
No STL import, connectors, joints, or persistence will be implemented yet.

## Constraints & Assumptions

- Follow the product spec in `ai_records/PROJECT.md`:
  - TypeScript as the primary language.
  - React for UI.
  - Three.js for rendering.
- Keep this effort narrowly focused on:
  - A single web app (tentatively `apps/web`).
  - Dev tooling and layout sufficient to show a live 3D viewport.
- Use Bun for scripts (dev/build/test) and keep configuration simple.
- Avoid premature decisions about:
  - State management library (Zustand/Recoil/etc.).
  - Styling system (CSS modules vs. Tailwind vs. others).
  - IndexedDB/persistence details.

Assumptions:

- Running `bun install` at the repo root is acceptable to fetch dependencies
  for the new app.
- The first app will eventually host all user flows described in the spec
  (import, connector authoring, joints, etc.), but only the viewport shell is
  in scope for this effort.

## Proposed Approach

1. **Create a web app skeleton under `apps/web`**
   - Use a Vite-style layout: `index.html`, `src/main.tsx`, `src/App.tsx`.
   - Configure React + TypeScript as the baseline stack.
   - Add minimal styling so the viewport fills most of the screen and a simple
     header or placeholder side panel is visible.

2. **Integrate Three.js into a dedicated viewport component**
   - Add a `Viewport3D` React component that:
     - Creates a Three.js scene, camera, and renderer.
     - Mounts the renderer into a canvas or container.
     - Sets up basic orbit controls around the origin.
   - Render a simple placeholder object (e.g., axes helper or cube) to
     demonstrate that rendering is working.

3. **Wire scripts and configuration**
   - Add app-specific `package.json` (if needed) or extend the root scripts to
     run the web app dev server via Bun.
   - Ensure a developer can start the app with a single command from the repo
     root (e.g., `bun run web:dev` or similar).
   - Keep configuration minimal and documented in the root `README.md` and/or
     an `apps/web/README.md`.

4. **Document layout and usage**
   - Document:
     - How to start the dev server.
     - Where future features (import, connectors, joints) will plug into this
       app (e.g., panels/components).

## Risks / Open Questions

- **Tooling overlap**: Vite introduces its own dev server and build pipeline.
  We should verify that Vite + Bun is a comfortable combination for you; if not,
  a future effort can switch to another bundler.
- **Testing stack**: This effort will likely not include a full automated
  testing setup beyond what Vite/React provides out of the box. A follow-up
  effort should define a testing approach (e.g., Vitest + React Testing
  Library) tailored to this app.
- **Styling conventions**: This plan keeps styling minimal; future efforts may
  refactor to a more opinionated styling system once UI complexity grows.

Status: Approved by user on 2025-11-29.

