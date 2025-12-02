# Commit Plan – Multi-joint lifecycle UI

1. **Refactor joint creation semantics** – make `handleCreateJoint` / `handleCreateFaceJoint` always append new joints with stable IDs, and keep deletion scoped to the targeted joint.
2. **Rework JointsPanel creation UI** – decouple connector dropdowns from joint mutation, add clear "Create joint" buttons, and add a single "Snap active joint" control.
3. **Wire selection and editing** – ensure selecting a joint via the connector list sets `activeJointId` and that only the active joint’s parameters are editable.
4. **Verify tests and persistence** – run existing Bun harnesses, update TESTING.md with commands and results, and add a HISTORY entry summarizing this effort.

During implementation, mark items as DONE and adjust if the actual commits differ slightly.
