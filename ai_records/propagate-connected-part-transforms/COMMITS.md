# Commit Plan – Propagate Connected-Part Transforms

1. Add graph utilities for part–joint connectivity and connected-component queries (with optional excluded joint) and unit tests. **(DONE)**
2. Introduce transform propagation helpers that apply a rigid-body delta transform across a set of parts based on connectivity, with tests. **(DONE)**
3. Wire manual per-part transforms in the React layer to use the propagation helpers, gated by `activeJointId` and the edited part. **(DONE)**
4. Update snap-to-joint flows to use the same propagation semantics when applying the active joint, and extend snap-related tests/harnesses. **(DONE)**
5. Final cleanup: documentation comments, small UI text tweaks if needed, and update HISTORY/ADR for the effort. **(DONE)**
