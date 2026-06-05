import { useRef, useEffect, useState } from 'react';
import { 
  forceSimulation, 
  forceLink, 
  forceManyBody, 
  forceCenter, 
  forceX, 
  forceY, 
  type SimulationNodeDatum 
} from 'd3-force';
import { X, Search } from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';

interface GraphNode extends SimulationNodeDatum {
  id: string;
  title: string;
  color: string;
  isMatch?: boolean;
}

interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  color: string;
}

export const GraphView = () => {
  const nodes = useCanvasStore(state => state.nodes);
  const edges = useCanvasStore(state => state.edges);
  const setIsGraphMode = useCanvasStore(state => state.setIsGraphMode);
  const setSelectedNodeId = useCanvasStore(state => state.setSelectedNodeId);
  const searchQuery = useCanvasStore(state => state.searchQuery);
  const setSearchQuery = useCanvasStore(state => state.setSearchQuery);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Navigation states
  const [transform, setTransform] = useState({ x: 0, y: 0, zoom: 1 });
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);

  // References for dragging and interaction tracking
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const isDraggingCanvas = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const draggedNode = useRef<GraphNode | null>(null);

  const simNodesRef = useRef<GraphNode[]>([]);

  // 1. D3 Force Simulation initialization
  useEffect(() => {
    // Sync React Flow nodes to D3 GraphNodes
    const q = searchQuery.toLowerCase();
    const gNodes: GraphNode[] = nodes.map(n => ({
      id: n.id,
      title: n.data.title as string || 'Untitled',
      color: n.data.color as string || '#7C3AED',
      isMatch: searchQuery 
        ? (n.data.title as string).toLowerCase().includes(q) || 
          (n.data.content as string).toLowerCase().includes(q) ||
          (n.data.tags as string[] || []).some(t => t.toLowerCase().includes(q))
        : true,
      x: Math.random() * 800 - 400,
      y: Math.random() * 600 - 300
    }));

    // Sync edges to links
    const gLinks: GraphLink[] = edges.map(e => ({
      source: e.source,
      target: e.target,
      color: e.data?.strokeColor as string || '#7C3AED'
    })).filter(l => 
      gNodes.some(n => n.id === l.source) && 
      gNodes.some(n => n.id === l.target)
    );

    simNodesRef.current = gNodes;

    // Run Force Simulation
    const simulation = forceSimulation<GraphNode>(gNodes)
      .force('link', forceLink<GraphNode, GraphLink>(gLinks).id(d => d.id).distance(80))
      .force('charge', forceManyBody().strength(-120))
      .force('center', forceCenter(0, 0))
      .force('x', forceX().strength(0.05))
      .force('y', forceY().strength(0.05));

    // Canvas drawing loop linked to D3 simulation tick
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const draw = () => {
      if (!canvas || !ctx) return;
      
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.clearRect(0, 0, width, height);

      // Save canvas state and apply zoom/pan matrix transformations
      ctx.save();
      ctx.translate(width / 2 + transformRef.current.x, height / 2 + transformRef.current.y);
      ctx.scale(transformRef.current.zoom, transformRef.current.zoom);

      // 1. Draw Links
      gLinks.forEach(link => {
        const sourceNode = typeof link.source === 'object' ? link.source as GraphNode : gNodes.find(n => n.id === link.source);
        const targetNode = typeof link.target === 'object' ? link.target as GraphNode : gNodes.find(n => n.id === link.target);

        if (sourceNode && targetNode && sourceNode.x !== undefined && sourceNode.y !== undefined && targetNode.x !== undefined && targetNode.y !== undefined) {
          ctx.beginPath();
          ctx.moveTo(sourceNode.x, sourceNode.y);
          ctx.lineTo(targetNode.x, targetNode.y);
          
          // Fade connection if search query doesn't match either node
          const isFaded = searchQuery && (!sourceNode.isMatch || !targetNode.isMatch);
          ctx.strokeStyle = isFaded ? 'rgba(255, 255, 255, 0.04)' : `${link.color}80`;
          ctx.lineWidth = isFaded ? 1 : 1.5;
          ctx.stroke();
        }
      });

      // 2. Draw Nodes
      gNodes.forEach(node => {
        if (node.x === undefined || node.y === undefined) return;

        const isFaded = searchQuery && !node.isMatch;
        const isHovered = hoveredNode?.id === node.id;

        // Draw node outer ring on hover
        if (isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, 14, 0, 2 * Math.PI);
          ctx.fillStyle = `${node.color}30`;
          ctx.fill();
        }

        // Draw node body
        ctx.beginPath();
        ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI);
        ctx.fillStyle = isFaded ? 'rgba(255, 255, 255, 0.15)' : node.color;
        ctx.fill();

        // Draw text label
        ctx.font = '10px Inter, system-ui, sans-serif';
        ctx.fillStyle = isFaded ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.8)';
        ctx.textAlign = 'center';
        ctx.fillText(node.title, node.x, node.y + 22);
      });

      ctx.restore();
      animationId = requestAnimationFrame(draw);
    };

    simulation.on('tick', () => {
      // Re-trigger rendering on tick updates
    });

    draw();

    return () => {
      simulation.stop();
      cancelAnimationFrame(animationId);
    };
  }, [nodes, edges, searchQuery, hoveredNode]);

  // Adjust canvas size to window boundaries
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // trigger initial

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Convert mouse client coordinates to simulation coordinates (incorporating zoom & pan)
  const getSimCoordinates = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left - canvas.width / 2;
    const y = clientY - rect.top - canvas.height / 2;

    return {
      x: (x - transform.x) / transform.zoom,
      y: (y - transform.y) / transform.zoom,
    };
  };

  // Find node under mouse
  const findNodeAtPosition = (x: number, y: number) => {
    return simNodesRef.current.find(node => {
      if (node.x === undefined || node.y === undefined) return false;
      const dist = Math.hypot(node.x - x, node.y - y);
      return dist <= 16; // Hit test radius
    }) || null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const simCoords = getSimCoordinates(e.clientX, e.clientY);
    const clickedNode = findNodeAtPosition(simCoords.x, simCoords.y);

    if (clickedNode) {
      draggedNode.current = clickedNode;
      // Anchor simulation nodes during drag
      clickedNode.fx = clickedNode.x;
      clickedNode.fy = clickedNode.y;
    } else {
      isDraggingCanvas.current = true;
      dragStart.current = {
        x: e.clientX - transform.x,
        y: e.clientY - transform.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const simCoords = getSimCoordinates(e.clientX, e.clientY);
    
    // Check hover
    const node = findNodeAtPosition(simCoords.x, simCoords.y);
    setHoveredNode(node);

    if (draggedNode.current) {
      draggedNode.current.fx = simCoords.x;
      draggedNode.current.fy = simCoords.y;
    } else if (isDraggingCanvas.current) {
      setTransform(prev => ({
        ...prev,
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      }));
    }
  };

  const handleMouseUp = () => {
    if (draggedNode.current) {
      // Release anchor
      draggedNode.current.fx = undefined;
      draggedNode.current.fy = undefined;
      draggedNode.current = null;
    }
    isDraggingCanvas.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomIntensity = 0.08;
    const scrollDelta = e.deltaY < 0 ? 1 : -1;
    
    setTransform(prev => {
      const nextZoom = Math.min(Math.max(prev.zoom + scrollDelta * zoomIntensity, 0.3), 3.0);
      return {
        ...prev,
        zoom: nextZoom,
      };
    });
  };

  // Node Click -> Double Click selects node and centers React Flow board
  const handleDoubleClick = (e: React.MouseEvent) => {
    const simCoords = getSimCoordinates(e.clientX, e.clientY);
    const clickedNode = findNodeAtPosition(simCoords.x, simCoords.y);

    if (clickedNode) {
      // Trigger select node in Zustand
      setSelectedNodeId(clickedNode.id);
      
      // Close graph mode (Wait, this returns back to canvas view)
      setIsGraphMode(false);
      
      // Panning center coordinates (handled by main view listener)
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-[#0A0A0A] overflow-hidden select-none flex flex-col pointer-events-auto"
      onWheel={handleWheel}
    >
      {/* Top Controls Overlay */}
      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-3 bg-[#151515]/90 border border-white/5 rounded-xl px-4 py-2 shadow-2xl backdrop-blur-md pointer-events-auto">
          <span className="text-xs font-bold tracking-widest text-primary-app uppercase flex items-center gap-1.5">
            Relationship Network Graph
          </span>
          <span className="text-[10px] text-color-secondary font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5">
            {nodes.length} Nodes
          </span>
        </div>

        {/* Global Search inside Graph */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-color-secondary absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search graph nodes..."
              className="bg-[#151515]/90 border border-white/5 rounded-xl px-3 py-2 pl-9 text-xs focus:outline-none focus:border-primary-app text-white placeholder-white/30 w-[240px] shadow-2xl backdrop-blur-md"
            />
          </div>

          <button
            onClick={() => setIsGraphMode(false)}
            className="p-2 rounded-xl bg-[#151515]/90 border border-white/5 text-color-secondary hover:text-white cursor-pointer hover:bg-white/5 shadow-2xl backdrop-blur-md"
            title="Close Graph View"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Graph Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        className="w-full h-full cursor-grab active:cursor-grabbing bg-[#0A0A0A]"
      />

      {/* Bottom Instructions Overlay */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#151515]/80 backdrop-blur-md border border-white/5 rounded-lg px-4 py-2 shadow-2xl text-[10px] text-color-secondary flex gap-4 pointer-events-none">
        <span>🖱️ Drag to Pan</span>
        <span>📜 Scroll to Zoom</span>
        <span>👉 Click Node twice to Edit on Canvas</span>
      </div>
    </div>
  );
};
export default GraphView;
