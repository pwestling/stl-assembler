# Commit Plan – Ball Connector Pivot Rotation

1. **Wire up effort scaffolding – DONE**
   - Added `PLAN.md`, `ADR.md`, `TESTING.md`, and `COMMITS.md` for the `ball-connector-pivot-rotation` effort.
2. **Implement pivot selection and rotation math – DONE**
   - Updated `App.tsx` to choose an appropriate ball connector pivot (selected connector if a ball, otherwise first ball) and adjust part position when rotations change so the pivot’s world position remains fixed.
3. **Add or adjust tests – DONE**
   - Introduced a focused test harness `apps/web/tools/run-ball-pivot-tests.ts` that verifies the pivot math and ensures behavior for parts with and without ball connectors matches expectations.
4. **Manual verification and polish – IN PROGRESS**
   - Manually exercise the workflow in the web app to confirm that rotation around ball connectors feels correct in both jointed and non-jointed scenarios, and tidy up any UI copy or minor issues discovered.

As work progresses, mark items as DONE and update descriptions to match the actual commits.
