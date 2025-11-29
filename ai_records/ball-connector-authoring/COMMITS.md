# Commit Plan – Ball Connector Authoring

1. [DONE] Define connector domain models in `apps/web` (connector types,
   `Connector` interface, and extend `Part` with optional `connectors`) without
   changing visible UI.
2. [DONE] Implement ball connector authoring mode in the viewport:
   - Add hit testing on parts, collect sample points, and compute fitted sphere
     center and radius.
   - Render ball connector gizmos that move correctly with part transforms and
     toggle authoring via a header button.
3. Add sidebar UI for connectors:
   - List connectors (grouped by part or in a dedicated section).
   - Support selecting and deleting connectors, with selection reflected in the
     viewport.
4. Add tests or a small harness for sphere fitting and any helper utilities,
   and perform manual UI verification of the full connector authoring flow.
