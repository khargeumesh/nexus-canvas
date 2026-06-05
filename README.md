# Nexus Canvas 🚀

Nexus Canvas is a local-first, next-generation visual knowledge management system inspired by Obsidian Canvas, Miro, and Notion. It features a premium, dark futuristic interface designed for developers, designers, and students to organize their thoughts spatially.

---

## 🎨 Design Theme & Aesthetics
- **Glassmorphism:** Frosted panels with soft borders and rich glowing shadows.
- **Cyberpunk / Sci-fi styling:** Deep background tones (`#0A0A0A`), neon accents (purple, cyan, emerald), and micro-animations.
- **Three Themes:** 
  - `Dark` (Standard space grey/purple)
  - `Midnight` (Slate blue/dark ocean)
  - `Cyberpunk` (Neon pink/neon cyan tech noir)

---

## ✨ Features

### 1. Infinite Canvas Workspace
- Pan and zoom smoothly using your mouse wheel, touchpad, or workspace controls.
- Snapping-to-grid option for clean layout alignment.
- Background dot grid and local minimap.
- Double-click anywhere on the empty grid to spawn a note card.

### 2. Markdown Note Cards
- View cards with beautiful live markdown renders (supporting headers, lists, code blocks, checklists, and tables).
- Double-click any note card to edit its title, markdown contents, tags, and header color.

### 3. Connection Lines & Relationship Arrows
- Drag handles from any node to draw connections.
- Double-click connection labels to name relationships (e.g., `Frontend --> React`).
- Customize line formats (straight, step, bezier) and line styles (dashed vs. solid, color overlays).

### 4. Interactive D3 Force Graph
- Switch to Graph Mode to view notes as nodes in a force-directed layout.
- Pan, zoom, and drag nodes. Double-click a graph node to jump to it on the infinite canvas.

### 5. Command Palette (`Ctrl + K`)
- Trigger commands from a keyboard prompt overlay: create template notes, switch themes, download backups, toggle grid snapping, or clear workspaces.

### 6. Local-First Offline Syncing
- Powered by IndexedDB (Dexie.js).
- Workspace is auto-saved as you draw. Refreshing or losing network connection does not lose data.

### 7. AI-Assisted Features
- **Auto-Summarize:** Let the local AI mock engine synthesize a summary of your markdown note.
- **Auto-Tags:** Scan contents and titles to auto-suggest relevant tags.
- **Connection Suggester:** Sidebar scans tag intersections to recommend new connection links between notes.

---

## 🎹 Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `N` | Create new note card at center |
| `Ctrl + K` | Open/Close Command Palette |
| `Ctrl + S` | Download JSON Workspace backup |
| `ESC` | Close active dialogs / editor cancel |

---

## 🛠️ Technology Stack
- **Framework:** React, Vite, TypeScript
- **Canvas:** `@xyflow/react` (React Flow v12)
- **Database:** Dexie.js (IndexedDB)
- **Styling:** Tailwind CSS v4, Framer Motion, Lucide Icons
- **Markdown:** `react-markdown`, `remark-gfm`
- **Simulation:** `d3-force`
- **Exporter:** `html-to-image`, `file-saver`

---

## 🚀 Setup & Running locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Build Production Bundle
```bash
npm run build
```
