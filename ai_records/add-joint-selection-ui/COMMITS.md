# Commit Plan – Add Joint Selection UI

## Planned Commits

1. **State and selection plumbing** – DONE  
   - Update state models and selection logic to support an explicit "active joint" concept and connector-scoped joint listings, including persistence of `activeJointId`.

2. **Connector-scoped joint listing UI** – DONE  
   - Extend the parts/connectors panel UI to display joints under each connector for the selected part and allow selecting an active joint that also selects its connector.

3. **Explicit snap-only joint application** – DONE  
   - Adjust the "snap joint" controls so snapping triggers only on button clicks by gating joint application on a version counter, and cover the behavior with existing Bun harnesses.

4. **Connector-based rotation pivot (including faces)** – DONE  
   - Update part rotation behavior to pivot around the selected connector (ball, socket, or face) and add math tests for the face-connector pivot case.

5. **Polish, tests, and records** – DONE  
   - Integrate the new state into project persistence, run the relevant harness scripts, and update PLAN/ADR/TESTING/COMMITS plus HISTORY for this effort.

If future changes diverge from this plan, update the statuses and descriptions to match the actual commits.
