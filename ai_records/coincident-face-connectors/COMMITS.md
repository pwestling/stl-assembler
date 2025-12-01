# Commit Plan – Coincident Face Connectors

## Planned Commits

1. **Domain and persistence foundations** – DONE
   - Extend connector and joint domain models to include face connectors and a discriminated `Joint` union.
   - Update project persistence to handle the new connector and joint shapes while remaining backward compatible with existing ball–socket data.
   - Keep visible behavior unchanged for ball/socket joints.

2. **Face geometry utilities and tests** – DONE
   - Implement plane fitting and face basis helpers for coincident face connectors, plus a small Bun harness for plane/basis verification.
   - Add any minimal mesh/triangle helpers needed to support face region detection from a picked triangle.

3. **Viewport and UI for face connector authoring** – DONE
   - Add an “Add face connector” mode to the app header and wire it into the viewport.
   - Implement click-based face detection from the selected part’s mesh, store face connector data on the part, and visualize the detected face region and normal.

4. **Face–face joints and solver** – DONE
   - Introduce a face–face joint representation using the new joint union, with offset/slide/twist parameters as per the ADR.
   - Extend the joints panel and joint application logic so users can create and update a single active face–face joint between two face connectors, and verify it via a Bun harness.

5. **Polish, documentation, and records** – IN PROGRESS
   - Update ADRs and effort records if implementation details diverge from the initial plan.
   - Run all relevant harness scripts and perform manual UI verification.
   - Prepare final notes for `ai_records/HISTORY.md` summarizing the effort.
