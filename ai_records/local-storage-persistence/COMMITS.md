# Commit Plan – Local Storage Persistence

1. **DONE** – Define a persistence-friendly project snapshot format and a `ProjectRepository` module that can save/load snapshots using IndexedDB, including STL binaries per part.
2. **DONE** – Extend the STL loading and `Part` model plumbing so that raw STL buffers are available to the persistence layer while keeping runtime usage centered on `THREE.BufferGeometry`.
3. **DONE** – Wire the React `App` component to hydrate initial state from the repository on startup and automatically persist state changes with a debounced `saveProject` call.
4. **DONE** – Add harness-style tests for the persistence module and update documentation in the web app README to briefly describe how local persistence works and its current limitations.
