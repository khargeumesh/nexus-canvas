import React, { useState, useMemo } from 'react';
import { useReactFlow } from '@xyflow/react';
import { 
  ArrowRight, 
  Sparkles,
  Download,
  Upload,
  RefreshCw,
  Trash
} from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';
import { db } from '../services/db';

export const Sidebar = () => {
  const nodes = useCanvasStore(state => state.nodes);
  const edges = useCanvasStore(state => state.edges);
  const setSelectedNodeId = useCanvasStore(state => state.setSelectedNodeId);
  const selectedNodeId = useCanvasStore(state => state.selectedNodeId);
  const restoreNote = useCanvasStore(state => state.restoreNote);
  const importWorkspace = useCanvasStore(state => state.importWorkspace);
  const settings = useCanvasStore(state => state.settings);
  const onConnect = useCanvasStore(state => state.onConnect);

  const { setCenter } = useReactFlow();

  const [activeSection, setActiveSection] = useState<'notes' | 'tags' | 'archive' | 'ai'>('notes');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [archivedNotes, setArchivedNotes] = useState<any[]>([]);

  // Load archived notes from DB when section is opened
  const loadArchivedNotes = async () => {
    try {
      const archived = await db.notes.filter(n => n.isArchived === true).toArray();
      setArchivedNotes(archived);
    } catch (e) {
      console.error(e);
    }
  };

  React.useEffect(() => {
    if (activeSection === 'archive') {
      loadArchivedNotes();
    }
  }, [activeSection, nodes]); // reload if nodes list updates (e.g. archiving a node)

  // Pan canvas to center on selected node
  const handleNodeClick = (node: any) => {
    setCenter(node.position.x + 160, node.position.y + 100, {
      zoom: 1.1,
      duration: 600,
    });
    setSelectedNodeId(node.id);
  };

  // Compile all unique tags
  const allTags = useMemo(() => {
    const tagsMap = new Map<string, number>();
    nodes.forEach(n => {
      if (n.data.isArchived) return;
      (n.data.tags as string[] || []).forEach(t => {
        tagsMap.set(t, (tagsMap.get(t) || 0) + 1);
      });
    });
    return Array.from(tagsMap.entries()).sort((a, b) => b[1] - a[1]);
  }, [nodes]);

  // Filter nodes by selected tag
  const filteredNodes = useMemo(() => {
    if (!selectedTag) return nodes;
    return nodes.filter(n => (n.data.tags as string[] || []).includes(selectedTag));
  }, [nodes, selectedTag]);

  // JSON Exporter
  const handleExportJSON = async () => {
    const notesInDB = await db.notes.toArray();
    const connectionsInDB = await db.connections.toArray();
    
    const exportData = {
      version: '1.0.0',
      notes: notesInDB,
      connections: connectionsInDB,
      settings: settings,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-canvas-workspace-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // JSON Importer
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        await importWorkspace(parsed);
        alert('Workspace imported successfully!');
      } catch (err) {
        alert('Invalid backup file. Please ensure it is a valid JSON workspace export.');
      }
    };
    reader.readAsText(file);
  };

  // AI Connection Suggestion logic (Local Heuristics)
  // Recommends connecting two nodes if they share tags but have no edge connecting them.
  const aiSuggestions = useMemo(() => {
    const suggestions: Array<{ source: any; target: any; tag: string }> = [];
    if (nodes.length < 2) return suggestions;

    // Check overlaps
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const noteA = nodes[i];
        const noteB = nodes[j];
        
        // Find overlapping tags
        const tagsA = new Set(noteA.data.tags as string[]);
        const tagsB = noteB.data.tags as string[];
        const commonTag = tagsB.find(t => tagsA.has(t) && t !== 'ai-generated');

        if (commonTag) {
          // Verify if they are already connected
          const isConnected = edges.some(
            e => (e.source === noteA.id && e.target === noteB.id) || 
                 (e.source === noteB.id && e.target === noteA.id)
          );

          if (!isConnected) {
            suggestions.push({
              source: noteA,
              target: noteB,
              tag: commonTag
            });
          }
        }
      }
    }
    return suggestions.slice(0, 5); // limit to top 5 recommendations
  }, [nodes, edges]);

  const handleConnectSuggestion = async (sourceId: string, targetId: string) => {
    await onConnect({ source: sourceId, target: targetId, sourceHandle: null, targetHandle: null });
  };

  const handleDeleteArchived = async (id: string) => {
    if (confirm('Delete this note permanently? This cannot be undone.')) {
      await db.notes.delete(id);
      // Remove related conns
      const conns = await db.connections.filter(c => c.source === id || c.target === id).toArray();
      for (const c of conns) {
        await db.connections.delete(c.id);
      }
      loadArchivedNotes();
    }
  };

  return (
    <div className={`absolute top-[80px] left-4 bottom-4 w-[280px] glass-panel rounded-2xl flex flex-col overflow-hidden z-40 transition-transform duration-300 pointer-events-auto ${
      settings.focusMode ? '-translate-x-[320px]' : 'translate-x-0'
    }`}>
      {/* Navigation tabs */}
      <div className="flex border-b border-white/5 bg-white/2">
        {(['notes', 'tags', 'archive', 'ai'] as const).map(section => (
          <button
            key={section}
            onClick={() => setActiveSection(section)}
            className={`flex-grow py-3 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer border-b ${
              activeSection === section 
                ? 'text-primary-app border-primary-app bg-white/5' 
                : 'text-color-secondary border-transparent hover:text-white'
            }`}
          >
            {section === 'ai' ? '🤖 AI' : section}
          </button>
        ))}
      </div>

      {/* Sections panel body */}
      <div className="flex-grow overflow-y-auto p-4 flex flex-col scrollbar-thin">
        {/* NOTES SECTION */}
        {activeSection === 'notes' && (
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-color-secondary mb-2">Note Directory</span>
            {nodes.length === 0 ? (
              <p className="text-[11px] text-color-secondary italic text-center py-4">No active notes. Double-click canvas to create one.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {nodes.map(n => (
                  <button
                    key={n.id}
                    onClick={() => handleNodeClick(n)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between cursor-pointer hover:bg-white/5 ${
                      selectedNodeId === n.id 
                        ? 'border-primary-app bg-primary-app/10' 
                        : 'border-white/5 bg-white/2'
                    }`}
                  >
                    <span className="font-semibold truncate pr-2 text-white">{(n.data.title as string) || 'Untitled'}</span>
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: n.data.color as string }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAGS EXPLORER */}
        {activeSection === 'tags' && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-color-secondary">Tag Index</span>
              {selectedTag && (
                <button 
                  onClick={() => setSelectedTag(null)}
                  className="text-[9px] text-accent-app font-semibold hover:text-white cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>

            {allTags.length === 0 ? (
              <p className="text-[11px] text-color-secondary italic text-center py-4">No tags added yet. Edit notes to add tags.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Tag pill list */}
                <div className="flex flex-wrap gap-1.5">
                  {allTags.map(([tag, count]) => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border font-mono transition-colors cursor-pointer ${
                        tag === selectedTag 
                          ? 'bg-primary-app/20 text-primary-app border-primary-app' 
                          : 'bg-white/5 text-color-secondary border-white/5 hover:text-white'
                      }`}
                    >
                      #{tag} ({count})
                    </button>
                  ))}
                </div>

                {/* Filtered notes directory */}
                {selectedTag && (
                  <div className="flex flex-col gap-1 border-t border-white/5 pt-3">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-color-secondary mb-1">Matching Notes</span>
                    {filteredNodes.map(n => (
                      <button
                        key={n.id}
                        onClick={() => handleNodeClick(n)}
                        className="w-full text-left p-2 rounded-lg bg-white/2 border border-white/5 hover:bg-white/5 text-xs font-semibold truncate text-white cursor-pointer"
                      >
                        {(n.data.title as string) || 'Untitled'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ARCHIVE PANEL */}
        {activeSection === 'archive' && (
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-color-secondary mb-2">Trash Bin</span>
            {archivedNotes.length === 0 ? (
              <p className="text-[11px] text-color-secondary italic text-center py-4">Trash bin is empty.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {archivedNotes.map(n => (
                  <div 
                    key={n.id} 
                    className="flex justify-between items-center p-2 rounded-lg bg-white/2 border border-white/5 text-xs text-white"
                  >
                    <span className="truncate pr-2 font-semibold text-white/80">{n.title}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={async () => {
                          await restoreNote(n.id);
                          loadArchivedNotes();
                        }}
                        className="p-1 rounded hover:bg-white/10 text-success-app cursor-pointer"
                        title="Restore Note"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteArchived(n.id)}
                        className="p-1 rounded hover:bg-red-500/20 text-red-400 cursor-pointer"
                        title="Delete Permanently"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI RELATIONSHIPS SUGGESTIONS */}
        {activeSection === 'ai' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5 pb-2 border-b border-white/5">
              <Sparkles className="w-3.5 h-3.5 text-accent-app" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-color-secondary">Semantic Suggestions</span>
            </div>

            <p className="text-[10px] text-color-secondary leading-relaxed">
              Based on common tag indexing, the AI agent suggests creating connections between these notes to build your knowledge graph:
            </p>

            {aiSuggestions.length === 0 ? (
              <p className="text-[11px] text-color-secondary italic text-center py-4 mt-2">
                No new connection recommendations available yet. Try adding identical tags to multiple note cards.
              </p>
            ) : (
              <div className="flex flex-col gap-3 mt-1">
                {aiSuggestions.map((s, idx) => (
                  <div 
                    key={idx}
                    className="p-3 bg-accent-app/5 border border-accent-app/10 rounded-xl flex flex-col gap-2 shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-white">
                      <span className="font-semibold truncate text-white">{(s.source.data.title as string)}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-accent-app flex-shrink-0" />
                      <span className="font-semibold truncate text-white">{(s.target.data.title as string)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-accent-app font-mono text-[9px]">#{s.tag}</span>
                      <button
                        onClick={() => handleConnectSuggestion(s.source.id, s.target.id)}
                        className="px-2 py-0.5 bg-accent-app text-black hover:text-white rounded text-[9px] font-bold cursor-pointer transition-colors"
                      >
                        Connect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Import / Export footer */}
      <div className="p-4 border-t border-white/5 bg-white/2 flex gap-2">
        <button
          onClick={handleExportJSON}
          className="flex-grow flex items-center justify-center gap-1.5 py-2 border border-white/10 hover:bg-white/5 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors"
          title="Backup workspace as JSON"
        >
          <Download className="w-3.5 h-3.5 text-primary-app" />
          Export JSON
        </button>

        <label 
          className="flex-grow flex items-center justify-center gap-1.5 py-2 border border-white/10 hover:bg-white/5 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors"
          title="Restore backup JSON"
        >
          <Upload className="w-3.5 h-3.5 text-accent-app" />
          Import
          <input 
            type="file" 
            accept=".json" 
            onChange={handleImportJSON} 
            className="hidden" 
          />
        </label>
      </div>
    </div>
  );
};
