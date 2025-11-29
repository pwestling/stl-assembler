# Commit Plan – Per-Part Transforms and Focus

1. [DONE] Extend the `Part` model to include a serializable transform and apply
   it in `Viewport3D` when creating meshes (no new UI yet).
2. [DONE] Add transform editing controls for the selected part in the sidebar,
   wiring them to update the `Part` state in `App`.
3. Implement a "Frame selected part" action using an imperative API on
   `Viewport3D`, and update documentation and `ai_records/HISTORY.md` for this
   effort.
