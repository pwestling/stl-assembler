# Commit Plan – Ball–Socket Joints & Snapping (v1)

1. Add a `Joint` domain model and basic joint state to `apps/web` without
   changing visible behavior.
2. Implement a joint snapping helper that computes the ball part’s position
   from connector definitions and part transforms, plus a small Bun-based
   harness script to validate its behavior.
3. Add a Joints panel to the sidebar that lets users create a ball–socket
   joint from existing connectors, inspect joints, adjust offset, and remove
   joints.
4. Wire joint state into the viewport so that creating or updating a joint
   immediately snaps the corresponding part, and run the relevant Bun scripts
   (geometry/joint harnesses) as a sanity check.

