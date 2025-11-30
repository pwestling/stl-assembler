# ADR – Local Storage Persistence

## Context

The STL Joint Assembler web app currently keeps all editing state in-memory. The product spec calls for client-side persistence using browser storage, with IndexedDB suggested as the backing store for project JSON and STL blobs. Users have already invested effort defining connectors and joints, so losing that work on page refresh is a poor experience.

## Options Considered

1. **Use `localStorage` only with JSON-serializable data**
   - Pros:
     - Very simple API and widely supported.
     - Easy to inspect and debug stored data.
   - Cons:
     - Limited storage capacity and synchronous API.
     - Cannot store large binary STL data efficiently; would require base64 encoding and may hit size limits quickly.
     - Would likely need to omit geometry and require users to re-import STLs on reload, reducing the value of persistence.

2. **Use IndexedDB for project state and STL binaries**
   - Pros:
     - Designed for larger datasets and binary blobs (`ArrayBuffer` / `Blob`).
     - Aligns with the v1 spec, which explicitly calls for IndexedDB-backed storage.
     - Allows storing STL binaries per part and reconstructing geometry on load.
   - Cons:
     - More complex async API with browser-specific quirks.
     - Harder to debug manually compared to `localStorage`.

3. **Defer persistence and only implement explicit export/import of project JSON files**
   - Pros:
     - Avoids browser storage APIs entirely.
     - Users can explicitly manage where project files live.
   - Cons:
     - Does not address the immediate request for "local storage persistence".
     - Requires users to remember to export before closing or refreshing.

## Decision

We will implement a small `ProjectRepository` that uses IndexedDB to persist a single "current project" snapshot, including:

- JSON-serializable project metadata (parts, transforms, connectors, joints, and selection state).
- Per-part STL binary blobs stored in a separate object store keyed by part IDs.

This approach:

- Aligns with the v1 spec’s recommendation to use IndexedDB.
- Provides a path to richer project import/export later (using the same snapshot format).
- Keeps the React app logic mostly ignorant of IndexedDB details by hiding them behind a dedicated module.

## Consequences

- The app gains automatic persistence of the current project between sessions (subject to browser storage quotas).
- We must handle failures gracefully, treating persistence as best-effort and logging errors instead of blocking the UI.
- Future schema changes (e.g., additional connector types) will require versioning and potential migration of stored snapshots, which this effort will prepare for by including a simple format version field.

