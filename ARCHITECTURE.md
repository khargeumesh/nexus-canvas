# Architecture Documentation - Nexus Canvas

Nexus Canvas is a local-first, infinite canvas knowledge management system designed for speed, responsiveness, and offline resilience. It combines a state-of-the-art canvas library with standard browser databases to provide a seamless visual editing experience.

---

## 1. System Components & Data Flow

```mermaid
graph TD
    User([User UI]) -->|Double Click / Drag| Canvas[React Flow Canvas Area]
    User -->|Ctrl+K / Search| Panels[Sidebar & Command Palette]
    
    Canvas -->|State Actions| Store[Zustand Store]
    Panels -->|State Actions| Store
    
    Store -->|Optimistic UI Updates| Canvas
    Store -->|Optimistic UI Updates| Panels
    
    Store -->|1. Async Write| DB_Sync[IndexedDB Write Queue]
    DB_Sync -->|2. Debounce Dragging (300ms)| Dexie[Dexie.js IndexedDB Client]
    Dexie -->|3. Local Storage| BrowserDB[(Browser IndexedDB)]
    
    Store -->|Export Action| Exporter[JSON / PNG / MD Exporter]
    Exporter -->|Download File| User
```

---

## 2. Data Model

### TypeScript Schemas (`src/types/index.ts`)
The project utilizes simple, strict TypeScript models to track node contents and connection edges:
- **`NoteNodeData`**: Represents a markdown note card. Holds the note properties like `id`, `title`, `content`, `tags`, `color`, creation dates, and metadata template details.
- **`ConnectionData`**: Represents a relationship arrow drawn between notes. Tracks target/source pointers, labels, line formatting styles (bezier/smoothstep/straight, dashed vs. solid, and stroke color).
- **`AppSettings`**: Tracks user configurations (snapping properties, visual themes, focus mode).

### IndexedDB Tables (`src/services/db.ts`)
We extend `Dexie` to configure a local database on the browser client with three primary tables:
1. `notes`: Keyed by `id`. Multi-entry indexing is applied to `*tags` and `isArchived` to allow ultra-fast database filtering. Includes node spatial positions (`x`, `y`).
2. `connections`: Keyed by `id`. Indexes the `source` and `target` node connections.
3. `settings`: Keyed by `key`. Stores individual user configurations as key-value pairs.

---

## 3. Canvas Rendering Strategy

The workspace rendering pipeline leverages `@xyflow/react` (React Flow v12) integrated with React component rendering:
- **Custom Nodes (`NoteNode.tsx`)**: Instead of basic text boxes, notes are rendered as interactive cards. React Flow maps coordinate changes dynamically while double-clicking injects an inline editor containing Markdown preview renderers (`react-markdown` and `remark-gfm`).
- **Custom Edges (`CustomEdge.tsx`)**: Customized SVG path calculators. They place interactive label overlays exactly on link curves, providing line styling selectors (straight/step/bezier) and delete indicators.
- **Search Highlighting**: To preserve high frame rates, searching filters notes on the fly. Nodes that do not match the query have their styles overwritten with an opacity filter (`opacity: 0.15`) and `pointer-events: none`, causing unrelated cards to fade into the background.

---

## 4. Performance Optimizations

To handle **500+ notes without lag**, the following performance architectures were implemented:

1. **Debounced Position Syncing**: Dragging a note fires position events at 60Hz. Writing to IndexedDB at this frequency would crash the main browser thread. We queue position coordinates in a memory map (`debouncedPositions`) and write them to IndexedDB using a 300ms debounce loop.
2. **Lazy Edge Animations**: Edge path overlays use CSS transforms and standard SVG elements. Animations (such as flowing dashes) are only active when selected or hovered, reducing GPU strain.
3. **No Heavy Libraries**: Complex chart libraries are excluded. Force Graph simulations (`GraphView.tsx`) are drawn directly onto a lightweight HTML5 `<canvas>` rendering context using `d3-force` equations, allowing the layout of thousands of relationship connections at 60 FPS.
4. **Optimistic State Updates**: State adjustments immediately take effect in React Flow's memory tree, while database commits resolve asynchronously in the background.
