## setup-build-tooling-and-scaffold

- **Description**: Initialize repo-level tooling and minimal directory scaffold.
- **Date**: 2025-11-29
- **Summary**:
  - Added `.mise.toml` pinning Bun and Python versions.
  - Introduced a root `README.md` describing tooling and layout.
  - Created `apps/`, `packages/`, and `tools/` directories with purpose-focused READMEs.
  - Added a minimal Bun starter entrypoint at `src/index.ts` and wired basic scripts in `package.json`.
- **Files**:
  - PLAN: `ai_records/setup-build-tooling-and-scaffold/PLAN.md`
  - ADR: `ai_records/setup-build-tooling-and-scaffold/ADR.md`
  - TESTING: `ai_records/setup-build-tooling-and-scaffold/TESTING.md`
  - COMMITS: `ai_records/setup-build-tooling-and-scaffold/COMMITS.md`

## scaffold-web-viewport

- **Description**: Scaffold the first React + TypeScript web app with a Three.js viewport.
- **Date**: 2025-11-29
- **Summary**:
  - Added effort planning records under `ai_records/scaffold-web-viewport/`.
  - Created `apps/web` React + TypeScript + Vite-style application shell with basic layout.
  - Implemented a Three.js-powered `Viewport3D` component with orbit controls, grid, axes, and a lit cube.
  - Wired root-level Bun scripts (`web:dev`, `web:build`, `web:preview`) and updated the root `README.md` with web app instructions.
- **Files**:
  - PLAN: `ai_records/scaffold-web-viewport/PLAN.md`
  - ADR: `ai_records/scaffold-web-viewport/ADR.md`
  - TESTING: `ai_records/scaffold-web-viewport/TESTING.md`
  - COMMITS: `ai_records/scaffold-web-viewport/COMMITS.md`
