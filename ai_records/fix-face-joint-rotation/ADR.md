# ADR – Fix face joint snapping with rotated reference part

## Context

Face–face joints should align two planar regions based on the **current world-space transforms** of the parts involved. A bug was observed where snapping a face–face joint produced correct alignment only when the non-moving (reference) part had zero rotation; if the reference part was rotated, the moving part’s face did not align correctly until that rotation was zeroed out.

Harness tests confirmed that `applyFaceFaceJoint` was not producing the correct orientation for the moving part when the reference part was rotated.

## Decision 1 – Derive rotation directly from basis matrices

Instead of going through a quaternion round-trip that produced incorrect results, we:

- Compute a target world-space basis for the reference face (including any twist) using `computeFaceBasisFromNormal` on the **world-space** normal and a twist quaternion.
- Compute a local basis for the moving face from its local normal.
- Construct a rotation matrix `R = T · B_local^{-1}` that maps the moving face’s local basis to the target world basis.
- Use `R` directly to:
  - Rotate the moving face’s anchor point into world space via `applyMatrix4`.
  - Extract the moving part’s new Euler rotation via `new THREE.Euler().setFromRotationMatrix(R, "XYZ")`.

### Consequences

- The moving part’s face normal is guaranteed to align with the target normal derived from the reference face, regardless of the reference part’s rotation.
- The solver no longer depends on quaternion conversion, avoiding the previous mismatch where the quaternion ended up representing an identity-like rotation.

## Decision 2 – Keep translation logic but use the corrected rotation

We kept the existing translation strategy:

- Compute `targetAnchorWorld` from the reference face point plus offset/slide in the reference face’s basis.
- Compute the world-space position of the moving face’s anchor point **after** applying the new rotation matrix.
- Set the moving part’s position so that its rotated anchor point coincides with `targetAnchorWorld`.

### Consequences

- Offset, slideX/slideY, and twist semantics remain the same; the bug fix is isolated to how the moving part’s rotation is computed.
- Projects and existing joints continue to behave as before when the reference part is unrotated, while now behaving correctly when the reference part is rotated.

Status: Implemented and verified by harness tests as of 2025-12-02.
