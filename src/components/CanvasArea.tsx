import React, { useEffect } from 'react';
import { 
  ReactFlow, 
  MiniMap, 
  Controls, 
  Background, 
  useReactFlow, 
  ConnectionMode,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useCanvasStore } from '../store/useCanvasStore';
import { NoteNode } from './NoteNode';
import { CustomEdge } from './CustomEdge';

// Bind custom node & edge components
const nodeTypes = {
  noteNode: NoteNode,
};

const edgeTypes = {
  customEdge: CustomEdge,
};

const CanvasArea = () => {
  const nodes = useCanvasStore(state => state.nodes);
  const edges = useCanvasStore(state => state.edges);
  const settings = useCanvasStore(state => state.settings);
  const addNote = useCanvasStore(state => state.addNote);
  const onNodesChange = useCanvasStore(state => state.onNodesChange);
  const onEdgesChange = useCanvasStore(state => state.onEdgesChange);
  const onConnect = useCanvasStore(state => state.onConnect);
  const setSelectedNodeId = useCanvasStore(state => state.setSelectedNodeId);
  const loadWorkspace = useCanvasStore(state => state.loadWorkspace);
  const isLoading = useCanvasStore(state => state.isLoading);
  const searchQuery = useCanvasStore(state => state.searchQuery);

  const { screenToFlowPosition, setCenter } = useReactFlow();

  // Load workspace on mount
  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Smooth-glide viewport to focus/center on matching search results
  useEffect(() => {
    if (!searchQuery) return;
    const q = searchQuery.toLowerCase();
    const match = nodes.find(n => 
      !n.data.isArchived && 
      ((n.data.title as string).toLowerCase().includes(q) || 
       (n.data.tags as string[] || []).some(t => t.toLowerCase().includes(q)))
    );
    if (match) {
      setCenter(match.position.x + 160, match.position.y + 100, {
        zoom: 1.1,
        duration: 800,
      });
      setSelectedNodeId(match.id);
    }
  }, [searchQuery, nodes, setCenter, setSelectedNodeId]);

  // Handle double click on pane to spawn note cards (like Obsidian / Miro)
  const onPaneDoubleClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest('.react-flow__pane') || target.closest('.react-flow__background')) {
      const flowPos = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      // Spawn slightly offset from the top left corner of cursor
      addNote(flowPos.x - 160, flowPos.y - 40);
    }
  };



  // Filter and dim nodes based on search query
  const displayNodes = React.useMemo(() => {
    if (!searchQuery) return nodes;
    const q = searchQuery.toLowerCase();
    return nodes.map(n => {
      const isMatch = 
        (n.data.title as string).toLowerCase().includes(q) || 
        (n.data.content as string).toLowerCase().includes(q) ||
        (n.data.tags as string[] || []).some(t => t.toLowerCase().includes(q));
      return {
        ...n,
        style: {
          ...n.style,
          opacity: isMatch ? 1 : 0.15,
          pointerEvents: isMatch ? 'all' : 'none' as any,
        }
      };
    });
  }, [nodes, searchQuery]);

  // Sync selection to Zustand store
  const onSelectionChange = ({ nodes: selectedNodes }: { nodes: Node[]; edges: Edge[] }) => {
    if (selectedNodes.length > 0) {
      setSelectedNodeId(selectedNodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-grow h-full w-full flex flex-col items-center justify-center bg-bg-app">
        <div className="flex flex-col items-center gap-4">
          {/* Futuristic Ring Loader */}
          <div className="w-12 h-12 rounded-full border-4 border-primary-app/20 border-t-primary-app animate-spin" />
          <span className="text-sm font-semibold tracking-widest text-color-secondary uppercase">Hydrating Knowledge Canvas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow h-full w-full relative" onDoubleClick={onPaneDoubleClick}>
      <ReactFlow
        nodes={displayNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={onSelectionChange}
        zoomOnDoubleClick={false}
        snapToGrid={settings.snapToGrid}
        snapGrid={[16, 16]}
        fitViewOptions={{ padding: 0.2 }}
        colorMode="dark"
        minZoom={0.1}
        maxZoom={2.0}
        // Custom connection line properties
        connectionMode={ConnectionMode.Loose}
      >
        <Background 
          style={{ stroke: 'var(--grid-color)', strokeWidth: 1.5 }}
          gap={16} 
          size={1} 
        />
        <Controls 
          position="bottom-right" 
          showInteractive={false} 
        />
        <MiniMap 
          position="bottom-left"
          zoomable 
          pannable 
        />
      </ReactFlow>

      {/* Double click instruction label (appears for empty canvas) */}
      {nodes.length === 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center pointer-events-none select-none animate-pulse max-w-[280px] p-6 glass-panel rounded-2xl border-white/5">
          <div className="w-10 h-10 rounded-full bg-primary-app/10 flex items-center justify-center mb-3 text-primary-app">
            🖱️
          </div>
          <p className="text-xs font-semibold text-color-primary leading-relaxed">
            Double-click anywhere on the grid to create your first markdown note card.
          </p>
        </div>
      )}
    </div>
  );
};

export default CanvasArea;
