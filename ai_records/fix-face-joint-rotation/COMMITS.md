# Commit Plan – Fix face joint snapping with rotated reference part

1. Extend `apps/web/tools/run-face-joint-tests.ts` to cover rotated reference-part scenarios and confirm the original bug. **(DONE)**
2. Adjust `applyFaceFaceJoint` to derive the moving part's rotation directly from the target and local face bases using a rotation matrix, and to use that matrix for both rotation and anchor positioning. **(DONE)**
3. Re-run face joint and transform propagation harnesses, update ADR/TESTING, and commit the fix. **(DONE)**
