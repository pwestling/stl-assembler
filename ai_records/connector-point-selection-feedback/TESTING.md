# Testing Strategy – Connector Point Selection Feedback

## Strategy

- Add focused React-level tests around the viewport/connector sampling logic
  where practical, or rely on manual verification for the purely visual aspects
  that depend on Three.js rendering.
- Manually verify end-to-end behavior in the running web app:
  - Enter “Add ball connector” mode, click on the selected part:
    - The overlay should indicate the current mode and show the number of
      points selected out of the required minimum.
    - Sample point markers should appear on the part where clicks occur.
    - After the required number of points is reached and a connector is
      created, both overlay and sample markers should clear.
  - Repeat the same flow for socket connectors.
  - Toggle between ball and socket modes mid-sampling and confirm markers and
    counts reset appropriately.
  - Exit connector authoring mode or change the selected part and confirm
    markers and counts reset.

## Tooling

- Use the existing web app dev server to exercise behavior manually:
  - `bun run web:dev` or the documented `bin/local-dev.sh` script.

## Automation Notes

- Because the sampling feedback is tightly coupled to Three.js rendering and
  pointer events in the canvas, automated tests would likely require a browser
  automation harness which is not yet present in this project.
- For this effort, we will rely on manual verification as described above and
  keep the implementation small and localized so it is easy to reason about.

