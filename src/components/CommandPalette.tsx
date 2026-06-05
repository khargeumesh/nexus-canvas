import React, { useState, useEffect, useRef } from 'react';
import { useCanvasStore } from '../store/useCanvasStore';
import { 
  Plus, 
  EyeOff, 
  Camera, 
  FileJson, 
  Trash2, 
  Grid, 
  Sparkles, 
  Palette, 
  FileText 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const CommandPalette = () => {
  const isOpen = useCanvasStore(state => state.commandPaletteOpen);
  const setIsOpen = useCanvasStore(state => state.setCommandPaletteOpen);
  
  const addNote = useCanvasStore(state => state.addNote);
  const toggleFocusMode = useCanvasStore(state => state.toggleFocusMode);
  const toggleSnapToGrid = useCanvasStore(state => state.toggleSnapToGrid);
  const isGraphMode = useCanvasStore(state => state.isGraphMode);
  const setIsGraphMode = useCanvasStore(state => state.setIsGraphMode);
  const setTheme = useCanvasStore(state => state.setTheme);
  const clearWorkspace = useCanvasStore(state => state.clearWorkspace);

  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Setup Commands List
  const commands = [
    {
      id: 'new-note',
      name: 'Create Blank Note',
      category: 'Notes',
      icon: <Plus className="w-4 h-4 text-primary-app" />,
      action: () => addNote(50, 50),
      shortcut: ['N'],
    },
    {
      id: 'new-daily',
      name: 'Create Daily Journal Note',
      category: 'Notes',
      icon: <FileText className="w-4 h-4 text-accent-app" />,
      action: () => addNote(50, 50, 'daily'),
    },
    {
      id: 'new-zettel',
      name: 'Create Zettelkasten Card',
      category: 'Notes',
      icon: <FileText className="w-4 h-4 text-purple-400" />,
      action: () => addNote(50, 50, 'zettelkasten'),
    },
    {
      id: 'new-mindmap',
      name: 'Create Mind Map Template',
      category: 'Notes',
      icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
      action: () => addNote(50, 50, 'mindmap'),
    },
    {
      id: 'new-project',
      name: 'Create Project Blueprint Plan',
      category: 'Notes',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      action: () => addNote(50, 50, 'project'),
    },
    {
      id: 'toggle-graph',
      name: 'Toggle Force Relationship Graph',
      category: 'Canvas',
      icon: <Sparkles className="w-4 h-4 text-cyan-400" />,
      action: () => setIsGraphMode(!isGraphMode),
    },
    {
      id: 'toggle-focus',
      name: 'Toggle Focus Mode (Hide Panels)',
      category: 'Canvas',
      icon: <EyeOff className="w-4 h-4 text-orange-400" />,
      action: () => toggleFocusMode(),
    },
    {
      id: 'toggle-grid',
      name: 'Toggle Canvas Grid Snapping',
      category: 'Canvas',
      icon: <Grid className="w-4 h-4 text-indigo-400" />,
      action: () => toggleSnapToGrid(),
    },
    {
      id: 'theme-dark',
      name: 'Switch to Dark Theme',
      category: 'Theme',
      icon: <Palette className="w-4 h-4 text-purple-500" />,
      action: () => setTheme('dark'),
    },
    {
      id: 'theme-midnight',
      name: 'Switch to Midnight Slate Theme',
      category: 'Theme',
      icon: <Palette className="w-4 h-4 text-blue-500" />,
      action: () => setTheme('midnight'),
    },
    {
      id: 'theme-cyberpunk',
      name: 'Switch to Cyberpunk Neon Theme',
      category: 'Theme',
      icon: <Palette className="w-4 h-4 text-pink-500" />,
      action: () => setTheme('cyberpunk'),
    },
    {
      id: 'export-json',
      name: 'Download Backup JSON Workspace',
      category: 'Export',
      icon: <FileJson className="w-4 h-4 text-success-app" />,
      action: () => {
        // Trigger export button clicking logic in sidebar helper
        const exportBtn = document.querySelector('[title="Backup workspace as JSON"]') as HTMLButtonElement;
        exportBtn?.click();
      },
      shortcut: ['Ctrl', 'S'],
    },
    {
      id: 'export-png',
      name: 'Download Viewport Canvas as PNG',
      category: 'Export',
      icon: <Camera className="w-4 h-4 text-blue-400" />,
      action: () => {
        const screenshotBtn = document.querySelector('[title="Export Canvas to PNG"]') as HTMLButtonElement;
        screenshotBtn?.click();
      },
    },
    {
      id: 'reset-workspace',
      name: 'Wipe Workspace (Delete All Notes)',
      category: 'Export',
      icon: <Trash2 className="w-4 h-4 text-red-500" />,
      action: () => {
        if (confirm('Delete all notes permanently? This cannot be undone.')) {
          clearWorkspace();
        }
      },
    },
  ];

  // Global Keyboard listener for Ctrl+K, Esc, N, Delete, Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Ctrl + K -> Open/Close Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
      
      // 2. Escape -> Close Palette
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }

      // If palette is open, ignore global shortcut hotkeys
      if (isOpen) return;

      // 3. N -> Add Note (Ensure we aren't typing in an input/textarea)
      const targetTag = (e.target as HTMLElement).tagName.toLowerCase();
      if (targetTag !== 'input' && targetTag !== 'textarea') {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          addNote(100, 100);
        }
        
        // 4. Ctrl + S -> Export JSON
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          const exportBtn = document.querySelector('[title="Backup workspace as JSON"]') as HTMLButtonElement;
          exportBtn?.click();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen, addNote, isGraphMode]);

  // Filter commands by search text
  const filtered = commands.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setSearch('');
    }
  }, [search, isOpen]);

  // Navigation handlers inside Command Palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
        setIsOpen(false);
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm pointer-events-auto">
          {/* Backdrop Closer */}
          <div className="absolute inset-0 cursor-zoom-out" onClick={() => setIsOpen(false)} />

          {/* Palette Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="w-full max-w-[540px] bg-[#121212]/90 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col z-[110] backdrop-blur-xl"
            onKeyDown={handleKeyDown}
          >
            {/* Input field */}
            <div className="flex items-center gap-3 p-4 border-b border-white/10">
              <span className="text-color-secondary font-mono text-sm">/</span>
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Type a command or search..."
                className="w-full bg-transparent text-sm text-white focus:outline-none placeholder-white/30"
              />
              <span className="text-[10px] text-color-secondary font-mono bg-white/5 border border-white/5 rounded px-1.5 py-0.5">
                ESC
              </span>
            </div>

            {/* Commands List */}
            <div className="max-h-[300px] overflow-y-auto p-2 flex flex-col scrollbar-thin">
              {filtered.length === 0 ? (
                <div className="text-center py-6 text-xs text-color-secondary italic">
                  No matching commands found.
                </div>
              ) : (
                filtered.map((cmd, idx) => (
                  <button
                    key={cmd.id}
                    onClick={() => {
                      cmd.action();
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                      idx === selectedIndex 
                        ? 'bg-primary-app/20 text-white' 
                        : 'text-color-secondary hover:text-white hover:bg-white/2'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {cmd.icon}
                      <span className="font-semibold text-white">{cmd.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase tracking-widest text-color-secondary font-mono">
                        {cmd.category}
                      </span>
                      {cmd.shortcut && (
                        <div className="flex gap-0.5">
                          {cmd.shortcut.map(key => (
                            <kbd 
                              key={key} 
                              className="text-[9px] bg-white/5 border border-white/5 px-1 py-0.5 rounded font-mono text-white/50"
                            >
                              {key}
                            </kbd>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Keybind Guide Footer */}
            <div className="p-3 bg-white/2 border-t border-white/5 flex gap-4 justify-center text-[10px] text-color-secondary">
              <span>↑↓ Navigation</span>
              <span>ENTER Execute</span>
              <span>ESC Close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
export default CommandPalette;
