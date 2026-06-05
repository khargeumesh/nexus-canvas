# AI Use Declaration - Nexus Canvas

This document outlines the usage of AI systems during the development of **Nexus Canvas**.

## 1. AI Tools Used
- **Antigravity (Google DeepMind):** Used as the primary agentic pair programmer. It handled direct workspace project generation, file creation, code replacements, and build verification.

---

## 2. Prompts Used

### Prompt 1: IndexedDB Integration & State Sync
```text
Design a local-first store using Zustand and Dexie.js (IndexedDB).
I need two tables: `notes` (stores position and markdown data) and `connections`.
To prevent lag while dragging nodes, implement a debounced write queue so that positions are saved to IndexedDB only 300ms after the drag stops.
Ensure standard CRUD actions (create, delete, duplicate, archive) sync instantly to the React Flow node state (optimistic UI) and then trigger async writes to the database.
```

### Prompt 2: D3 Force Directed Network Graph
```text
Write a custom HTML5 Canvas-based relationship network graph.
I want to use d3-force to simulate gravity, node repulsion, and central link forces.
The canvas should render node circles colored according to their custom hex colors, with note titles drawn as text labels underneath.
Implement mouse drag behavior on node coordinates, pan support by dragging empty space, and zoom using the mouse scroll wheel.
Double-clicking a node should select it, close the graph view, and center the main React Flow canvas on it.
```

### Prompt 3: Custom Connection Edges
```text
Create a CustomEdge component for React Flow.
It should support Bezier, Smoothstep, and Straight paths.
Draw a curved SVG stroke that glows when selected.
Render an interactive label badge in the center of the line. On double-click, it should turn into an text input to name the connection.
On hover, show a small action menu to delete the connection or change the style (solid vs dashed, line color presets).
```

### Prompt 4: AI Recommendations Heuristic
```text
In the sidebar, add an "AI Suggestions" panel.
Write a client-side heuristic function that scans the active notes. If two notes share at least one tag (except generic tag names) and do not have an existing connection edge between them, recommend connecting them.
Show the overlapping tag and add a "Connect" button that automatically creates the edge.
```

---

## 3. AI Generated Code
- **`src/store/useCanvasStore.ts`**: The debounced queue mechanism, Zustand actions, and Dexie database transaction sync.
- **`src/components/GraphView.tsx`**: D3 Force simulation setup, canvas coordinate projection transformations, and mouse event calculations.
- **`src/components/CustomEdge.tsx`**: React Flow path integrations, styling dropdown menu overlays, and label editor inputs.
- **`src/components/Sidebar.tsx`**: The tag-intersection analyzer that compiles local AI recommendations.
- **`src/components/NoteNode.tsx`**: Markdown viewer, color Preset loops, and mock AI tag/summary delay generators.
