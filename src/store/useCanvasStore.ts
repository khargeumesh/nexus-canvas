import { create } from 'zustand';
import { 
  addEdge, 
  applyNodeChanges, 
  applyEdgeChanges, 
  type Node, 
  type Edge, 
  type OnNodesChange, 
  type OnEdgesChange, 
  type Connection 
} from '@xyflow/react';
import { db } from '../services/db';
import type { DBNote } from '../services/db';
import type { NoteNodeData, ConnectionData, AppSettings, WorkspaceExport } from '../types';

// Debounce helper for position savings to IndexedDB (avoids DB bottlenecks during continuous dragging)
const debouncedPositions = new Map<string, { x: number; y: number }>();
let positionSaveTimeout: any = null;

const commitPositionsToDB = async () => {
  if (debouncedPositions.size === 0) return;
  const updates = Array.from(debouncedPositions.entries());
  debouncedPositions.clear();

  try {
    await db.transaction('rw', db.notes, async () => {
      for (const [id, pos] of updates) {
        await db.notes.update(id, { x: pos.x, y: pos.y });
      }
    });
  } catch (error) {
    console.error('Failed to commit node positions to IndexedDB', error);
  }
};

const queuePositionSave = (id: string, x: number, y: number) => {
  debouncedPositions.set(id, { x, y });
  if (positionSaveTimeout) clearTimeout(positionSaveTimeout);
  positionSaveTimeout = setTimeout(commitPositionsToDB, 300);
};

// Default Settings
const defaultSettings: AppSettings = {
  theme: 'dark',
  snapToGrid: true,
  autoAlign: false,
  focusMode: false,
};

interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  settings: AppSettings;
  searchQuery: string;
  selectedNodeId: string | null;
  commandPaletteOpen: boolean;
  isGraphMode: boolean;
  isLoading: boolean;

  // Initialization
  loadWorkspace: () => Promise<void>;

  // Note CRUD
  addNote: (x: number, y: number, templateType?: string) => Promise<string>;
  updateNoteData: (id: string, updates: Partial<NoteNodeData>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  duplicateNote: (id: string) => Promise<void>;
  archiveNote: (id: string) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  
  // Connection CRUD
  updateConnection: (id: string, label: string, styleUpdates: Partial<ConnectionData>) => Promise<void>;
  deleteConnection: (id: string) => Promise<void>;

  // React Flow Handlers
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: (connection: Connection) => Promise<void>;

  // UI Utilities
  setSearchQuery: (query: string) => void;
  setSelectedNodeId: (id: string | null) => void;
  setTheme: (theme: AppSettings['theme']) => Promise<void>;
  toggleFocusMode: () => Promise<void>;
  toggleSnapToGrid: () => Promise<void>;
  toggleAutoAlign: () => Promise<void>;
  setCommandPaletteOpen: (open: boolean) => void;
  setIsGraphMode: (isGraph: boolean) => void;
  
  // Workspace Actions
  importWorkspace: (data: any) => Promise<void>;
  clearWorkspace: () => Promise<void>;
  
  // AI Mock Helpers
  generateAISummary: (id: string) => Promise<void>;
  generateAITags: (id: string) => Promise<void>;
}

// Helper to convert DBNote to React Flow Node
const dbNoteToNode = (note: DBNote): Node => ({
  id: note.id,
  type: 'noteNode',
  position: { x: note.x, y: note.y },
  data: {
    id: note.id,
    title: note.title,
    content: note.content,
    tags: note.tags,
    color: note.color,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    isArchived: note.isArchived,
    template: note.template,
  },
  dragHandle: '.drag-handle',
});

// Helper to convert ConnectionData to React Flow Edge
const dbConnectionToEdge = (conn: ConnectionData): Edge => ({
  id: conn.id,
  source: conn.source,
  target: conn.target,
  type: 'customEdge',
  data: {
    id: conn.id,
    label: conn.label || '',
    styleType: conn.styleType,
    strokeColor: conn.strokeColor,
    strokeDash: conn.strokeDash,
  },
  animated: conn.strokeDash,
});

export const useCanvasStore = create<CanvasState>((set, get) => ({
  nodes: [],
  edges: [],
  settings: defaultSettings,
  searchQuery: '',
  selectedNodeId: null,
  commandPaletteOpen: false,
  isGraphMode: false,
  isLoading: true,

  loadWorkspace: async () => {
    set({ isLoading: true });
    try {
      // 1. Load settings
      const settingsRecords = await db.settings.toArray();
      const loadedSettings = { ...defaultSettings };
      settingsRecords.forEach(record => {
        (loadedSettings as any)[record.key] = record.value;
      });

      // Update HTML theme class
      const root = window.document.documentElement;
      root.className = ''; // Reset
      if (loadedSettings.theme !== 'dark') {
        root.classList.add(`theme-${loadedSettings.theme}`);
      }

      // 2. Load active notes (unarchived)
      const notesInDB = await db.notes.filter(n => !n.isArchived).toArray();
      const initialNodes = notesInDB.map(dbNoteToNode);

      // 3. Load connections
      const connsInDB = await db.connections.toArray();
      // Ensure only edges pointing to loaded active notes are loaded
      const activeNodeIds = new Set(initialNodes.map(n => n.id));
      const initialEdges = connsInDB
        .filter(c => activeNodeIds.has(c.source) && activeNodeIds.has(c.target))
        .map(dbConnectionToEdge);

      set({
        nodes: initialNodes,
        edges: initialEdges,
        settings: loadedSettings,
        isLoading: false
      });
    } catch (error) {
      console.error('Failed to load workspace from IndexedDB', error);
      set({ isLoading: false });
    }
  },

  addNote: async (x, y, templateType) => {
    const id = crypto.randomUUID();
    const now = Date.now();

    // Prevent direct node stacking (add offset if a note exists at this coordinate)
    let spawnX = x;
    let spawnY = y;
    const hasOverlap = get().nodes.some(
      n => Math.abs(n.position.x - spawnX) < 15 && Math.abs(n.position.y - spawnY) < 15
    );
    if (hasOverlap) {
      spawnX += Math.floor(Math.random() * 120) - 60;
      spawnY += Math.floor(Math.random() * 120) - 60;
    }
    
    // Setup template defaults
    let title = 'Untitled Note';
    let content = 'Double-click to start editing markdown...';
    let tags: string[] = [];
    let color = '#7C3AED'; // default purple

    if (templateType === 'zettelkasten') {
      title = 'Zettel: Concept Title';
      content = `# Reference ID: ${now}\n\n## Summary\nBrief summary of the concept.\n\n## Source\n- Link or Book citation\n\n## Related Notes\n- [[RelatedNoteId]]`;
      tags = ['zettel', 'inbox'];
      color = '#06B6D4'; // cyan
    } else if (templateType === 'mindmap') {
      title = 'Core Idea';
      content = `# Core Idea Name\n\n- Sub-branch 1\n  - Sub-sub-branch A\n- Sub-branch 2`;
      tags = ['mindmap', 'brainstorm'];
      color = '#10B981'; // emerald
    } else if (templateType === 'project') {
      title = 'Project Blueprint';
      content = `# Project: Outline\n\n## Tasks\n- [ ] Task 1\n- [ ] Task 2\n- [ ] Task 3\n\n## Timeline\nMilestone details here.`;
      tags = ['project', 'planning'];
      color = '#F59E0B'; // amber
    } else if (templateType === 'study') {
      title = 'Study Topic Notes';
      content = `# Study Topic: Description\n\n## Key Takeaways\n1. Takeaway one.\n2. Takeaway two.\n\n## Summary Question\n- What is the primary concept?`;
      tags = ['study', 'notes'];
      color = '#EC4899'; // pink
    } else if (templateType === 'brainstorm') {
      title = 'Brainstorm Session';
      content = `# Brainstorm Topic\n\n- Trigger Question: What if...?\n- Idea list:\n  - Idea A\n  - Idea B\n  - Idea C`;
      tags = ['brainstorm', 'ideas'];
      color = '#8B5CF6'; // violet
    } else if (templateType === 'daily') {
      const todayStr = new Date().toLocaleDateString(undefined, { 
        year: 'numeric', month: 'long', day: 'numeric' 
      });
      title = `Daily Note: ${todayStr}`;
      content = `# Journal: ${todayStr}\n\n## Tasks for Today\n- [ ] Task A\n- [ ] Task B\n\n## Notes & Thoughts\n- Free writing here...`;
      tags = ['daily-note', 'journal'];
      color = '#6366F1'; // indigo
    }

    const noteData: DBNote = {
      id,
      title,
      content,
      tags,
      color,
      createdAt: now,
      updatedAt: now,
      isArchived: false,
      template: templateType,
      x: spawnX,
      y: spawnY
    };

    // Save to DB
    await db.notes.add(noteData);

    // Update state
    const newNode = dbNoteToNode(noteData);
    newNode.data.autoEdit = true;
    set(state => ({
      nodes: [...state.nodes, newNode]
    }));

    return id;
  },

  updateNoteData: async (id, updates) => {
    const now = Date.now();
    const currentNote = await db.notes.get(id);
    if (!currentNote) return;

    const dbUpdates = {
      ...updates,
      updatedAt: now,
    };

    await db.notes.update(id, dbUpdates);

    set(state => ({
      nodes: state.nodes.map(n => {
        if (n.id === id) {
          return {
            ...n,
            data: {
              ...n.data,
              ...dbUpdates,
            }
          };
        }
        return n;
      })
    }));
  },

  deleteNote: async (id) => {
    // 1. Delete note from DB
    await db.notes.delete(id);
    
    // 2. Delete all related connections from DB
    const connsToDelete = await db.connections
      .filter(c => c.source === id || c.target === id)
      .toArray();
    
    for (const conn of connsToDelete) {
      await db.connections.delete(conn.id);
    }

    // 3. Update React Flow state
    set(state => ({
      nodes: state.nodes.filter(n => n.id !== id),
      edges: state.edges.filter(e => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId
    }));
  },

  duplicateNote: async (id) => {
    const currentNote = await db.notes.get(id);
    if (!currentNote) return;

    // Offset position slightly to make the duplicate visible
    const newId = crypto.randomUUID();
    const now = Date.now();
    const duplicated: DBNote = {
      ...currentNote,
      id: newId,
      title: `${currentNote.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
      x: currentNote.x + 40,
      y: currentNote.y + 40,
    };

    await db.notes.add(duplicated);

    set(state => ({
      nodes: [...state.nodes, dbNoteToNode(duplicated)]
    }));
  },

  archiveNote: async (id) => {
    await db.notes.update(id, { isArchived: true });
    
    // Filter out node and related edges from the active board view
    set(state => ({
      nodes: state.nodes.filter(n => n.id !== id),
      edges: state.edges.filter(e => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId
    }));
  },

  restoreNote: async (id) => {
    await db.notes.update(id, { isArchived: false });
    
    // Reload note
    const restoredNote = await db.notes.get(id);
    if (!restoredNote) return;

    const restoredNode = dbNoteToNode(restoredNote);

    // Fetch related connections that can be restored (since nodes now exist again)
    const connsInDB = await db.connections.filter(c => c.source === id || c.target === id).toArray();
    
    set(state => {
      // Find what other nodes are already active
      const activeNodeIds = new Set([...state.nodes.map(n => n.id), id]);
      const validRestoredEdges = connsInDB
        .filter(c => activeNodeIds.has(c.source) && activeNodeIds.has(c.target))
        .map(dbConnectionToEdge);

      return {
        nodes: [...state.nodes, restoredNode],
        edges: [...state.edges, ...validRestoredEdges]
      };
    });
  },

  updateConnection: async (id, label, styleUpdates) => {
    const existing = await db.connections.get(id);
    if (!existing) return;

    const updatedConn = {
      ...existing,
      label,
      ...styleUpdates,
    };

    await db.connections.update(id, updatedConn);

    set(state => ({
      edges: state.edges.map(e => {
        if (e.id === id) {
          return dbConnectionToEdge(updatedConn);
        }
        return e;
      })
    }));
  },

  deleteConnection: async (id) => {
    await db.connections.delete(id);
    set(state => ({
      edges: state.edges.filter(e => e.id !== id)
    }));
  },

  onNodesChange: (changes) => {
    set(state => {
      const nextNodes = applyNodeChanges(changes, state.nodes);

      // Extract node dragging position changes and update IndexedDB asynchronously
      changes.forEach(change => {
        if (change.type === 'position' && change.position && change.id) {
          queuePositionSave(change.id, change.position.x, change.position.y);
        }
      });

      return { nodes: nextNodes };
    });
  },

  onEdgesChange: (changes) => {
    set(state => ({
      edges: applyEdgeChanges(changes, state.edges)
    }));
  },

  onConnect: async (connection) => {
    if (!connection.source || !connection.target) return;
    const id = `edge-${crypto.randomUUID()}`;

    const newConn: ConnectionData = {
      id,
      source: connection.source,
      target: connection.target,
      label: '',
      styleType: 'bezier',
      strokeColor: '#7C3AED', // default primary purple
      strokeDash: false,
    };

    await db.connections.add(newConn);

    set(state => ({
      edges: addEdge(dbConnectionToEdge(newConn), state.edges)
    }));
  },

  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  setTheme: async (theme) => {
    await db.settings.put({ key: 'theme', value: theme });
    
    // Apply visual CSS theme class
    const root = window.document.documentElement;
    root.className = ''; // Reset
    if (theme !== 'dark') {
      root.classList.add(`theme-${theme}`);
    }

    set(state => ({
      settings: {
        ...state.settings,
        theme,
      }
    }));
  },

  toggleFocusMode: async () => {
    const nextVal = !get().settings.focusMode;
    await db.settings.put({ key: 'focusMode', value: nextVal });
    set(state => ({
      settings: {
        ...state.settings,
        focusMode: nextVal,
      }
    }));
  },

  toggleSnapToGrid: async () => {
    const nextVal = !get().settings.snapToGrid;
    await db.settings.put({ key: 'snapToGrid', value: nextVal });
    set(state => ({
      settings: {
        ...state.settings,
        snapToGrid: nextVal,
      }
    }));
  },

  toggleAutoAlign: async () => {
    const nextVal = !get().settings.autoAlign;
    await db.settings.put({ key: 'autoAlign', value: nextVal });
    set(state => ({
      settings: {
        ...state.settings,
        autoAlign: nextVal,
      }
    }));
  },

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setIsGraphMode: (isGraph) => set({ isGraphMode: isGraph }),

  importWorkspace: async (data: WorkspaceExport) => {
    set({ isLoading: true });
    try {
      await db.transaction('rw', db.notes, db.connections, db.settings, async () => {
        // Clear current DB
        await db.notes.clear();
        await db.connections.clear();
        await db.settings.clear();

        // Import Settings
        const importedSettings = data.settings || defaultSettings;
        for (const [key, val] of Object.entries(importedSettings)) {
          await db.settings.put({ key, value: val });
        }

        // Import Notes
        for (const note of data.notes) {
          await db.notes.put({
            id: note.id,
            title: note.title,
            content: note.content,
            tags: note.tags,
            color: note.color,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
            isArchived: note.isArchived,
            x: note.x,
            y: note.y
          });
        }

        // Import Connections
        for (const conn of data.connections) {
          await db.connections.put(conn);
        }
      });

      // Reload
      await get().loadWorkspace();
    } catch (e) {
      console.error('Failed to import workspace JSON', e);
      set({ isLoading: false });
    }
  },

  clearWorkspace: async () => {
    set({ isLoading: true });
    await db.notes.clear();
    await db.connections.clear();
    await db.settings.clear();
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      isLoading: false
    });
  },

  // AI Mock Engine
  generateAISummary: async (id) => {
    const note = await db.notes.get(id);
    if (!note) return;

    // Simulate network delay
    await new Promise(r => setTimeout(r, 800));

    const contentWords = note.content.split(/\s+/).filter(Boolean).length;
    let summary = `This note explores key topics related to "${note.title}". `;
    if (contentWords > 10) {
      summary += `It focuses on detailing sections like "${note.content.substring(0, 40)}..." and lays out spatial relations.`;
    } else {
      summary += `Currently, it acts as a short stub or initial brainstorming node. Expand details for richer AI synthesis.`;
    }

    const updatedContent = `${note.content}\n\n---\n**🤖 AI Summary:** *${summary}*`;
    await get().updateNoteData(id, { content: updatedContent });
  },

  generateAITags: async (id) => {
    const note = await db.notes.get(id);
    if (!note) return;

    // Simulate network delay
    await new Promise(r => setTimeout(r, 600));

    // Simple heuristic parser for content
    const text = (note.title + ' ' + note.content).toLowerCase();
    const candidateTags = ['react', 'vite', 'notion', 'obsidian', 'knowledge', 'design', 'architecture', 'database', 'project', 'canvas'];
    const suggested = candidateTags.filter(tag => text.includes(tag));
    
    // Add default AI tag
    const uniqueTags = Array.from(new Set([...note.tags, ...suggested, 'ai-generated']));
    await get().updateNoteData(id, { tags: uniqueTags });
  }
}));
