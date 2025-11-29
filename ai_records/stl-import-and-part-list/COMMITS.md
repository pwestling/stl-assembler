# Commit Plan – STL Import and Part List

1. [DONE] Define minimal `Part` model and app-level state in `apps/web` (no
   behavior changes visible yet).
2. [DONE] Implement STL loader utility (binary and ASCII) and a small test
   harness for basic parsing behavior.
3. [DONE] Wire STL import UI in the web app and use the loader to create parts
   and meshes in the viewport.
4. [DONE] Add a basic parts list sidebar panel and simple selection/highlighting
   between the list and viewport.
