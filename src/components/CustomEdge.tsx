import { useState } from 'react';
import { 
  getBezierPath, 
  getSmoothStepPath, 
  getStraightPath, 
  EdgeLabelRenderer, 
  type EdgeProps
} from '@xyflow/react';
import { Trash2, Type, Paintbrush } from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';

const COLOR_OPTIONS = ['#7C3AED', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#9CA3AF'];

export const CustomEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  markerEnd
}: EdgeProps) => {
  const edgeData = data as any;
  const updateConnection = useCanvasStore(state => state.updateConnection);
  const deleteConnection = useCanvasStore(state => state.deleteConnection);

  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelInput, setLabelInput] = useState(edgeData?.label || '');
  const [showStyleMenu, setShowStyleMenu] = useState(false);

  // Determine path style
  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  const styleType = edgeData?.styleType || 'bezier';

  if (styleType === 'straight') {
    [edgePath, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  } else if (styleType === 'smoothstep') {
    [edgePath, labelX, labelY] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  } else {
    [edgePath, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  }

  const handleSaveLabel = () => {
    updateConnection(id, labelInput, {});
    setIsEditingLabel(false);
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveLabel();
    }
  };

  const handleStyleChange = (updates: any) => {
    updateConnection(id, edgeData?.label || '', updates);
  };

  const strokeColor = edgeData?.strokeColor || '#7C3AED';
  const isDashed = edgeData?.strokeDash || false;

  return (
    <>
      {/* Edge Path SVG */}
      <path
        id={id}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 3 : 2,
          strokeDasharray: isDashed ? '6,4' : undefined,
          filter: selected ? `drop-shadow(0px 0px 4px ${strokeColor}80)` : undefined,
          transition: 'stroke 0.2s ease, stroke-width 0.2s ease',
        }}
        className="react-flow__edge-path fill-none cursor-pointer"
        d={edgePath}
        markerEnd={markerEnd}
      />

      {/* Edge Label Controls */}
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan group z-20 flex flex-col items-center"
        >
          {isEditingLabel ? (
            <input
              type="text"
              value={labelInput}
              onChange={e => setLabelInput(e.target.value)}
              onBlur={handleSaveLabel}
              onKeyDown={handleLabelKeyDown}
              autoFocus
              className="bg-[#151515] border border-primary-app/40 rounded px-2 py-0.5 text-[10px] font-medium text-white focus:outline-none focus:ring-1 focus:ring-primary-app shadow-lg"
            />
          ) : (
            <div className="flex flex-col items-center gap-1">
              {/* Labeled Connection Badge */}
              <div 
                onDoubleClick={() => setIsEditingLabel(true)}
                className={`text-[9px] font-semibold px-2 py-0.5 rounded-full select-none cursor-text transition-all duration-200 ${
                  edgeData?.label 
                    ? 'bg-[#151515] border shadow-md' 
                    : 'bg-transparent border-none opacity-0 group-hover:opacity-100 group-hover:bg-[#151515] group-hover:border'
                }`}
                style={{
                  borderColor: selected ? strokeColor : 'rgba(255, 255, 255, 0.08)',
                  color: edgeData?.label ? 'white' : 'rgba(255, 255, 255, 0.4)'
                }}
              >
                {edgeData?.label || 'add label'}
              </div>

              {/* Edge Options Popup on Hover */}
              <div className="flex items-center gap-1 bg-[#151515]/90 border border-white/5 rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-xl backdrop-blur-sm scale-90">
                <button
                  onClick={() => setIsEditingLabel(true)}
                  className="p-1 rounded hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
                  title="Edit Label"
                >
                  <Type className="w-2.5 h-2.5" />
                </button>
                
                <button
                  onClick={() => setShowStyleMenu(!showStyleMenu)}
                  className="p-1 rounded hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
                  title="Line Styling"
                >
                  <Paintbrush className="w-2.5 h-2.5" />
                </button>

                <button
                  onClick={() => deleteConnection(id)}
                  className="p-1 rounded hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                  title="Delete Connection"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>

              {/* Secondary Style Menu */}
              {showStyleMenu && (
                <div className="flex flex-col gap-1.5 p-2 bg-[#1b1b1b] border border-white/10 rounded-lg shadow-2xl mt-1 w-[120px] scale-95 origin-top">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-color-secondary pb-1 border-b border-white/5">Style</span>
                  
                  {/* Line Type Selection */}
                  <div className="flex justify-between gap-1">
                    {['bezier', 'smoothstep', 'straight'].map(t => (
                      <button
                        key={t}
                        onClick={() => handleStyleChange({ styleType: t })}
                        className={`text-[8px] px-1 py-0.5 rounded capitalize flex-grow font-semibold cursor-pointer ${
                          styleType === t ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'bg-white/5 text-color-secondary hover:text-white'
                        }`}
                      >
                        {t === 'smoothstep' ? 'step' : t}
                      </button>
                    ))}
                  </div>

                  {/* Dash Type Selection */}
                  <div className="flex justify-between gap-1 mt-0.5">
                    <button
                      onClick={() => handleStyleChange({ strokeDash: false })}
                      className={`text-[8px] px-1 py-0.5 rounded flex-grow font-semibold cursor-pointer ${
                        !isDashed ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'bg-white/5 text-color-secondary hover:text-white'
                      }`}
                    >
                      Solid
                    </button>
                    <button
                      onClick={() => handleStyleChange({ strokeDash: true })}
                      className={`text-[8px] px-1 py-0.5 rounded flex-grow font-semibold cursor-pointer ${
                        isDashed ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'bg-white/5 text-color-secondary hover:text-white'
                      }`}
                    >
                      Dashed
                    </button>
                  </div>

                  {/* Color Preset Palette */}
                  <div className="grid grid-cols-4 gap-1 mt-1 justify-items-center">
                    {COLOR_OPTIONS.map(c => (
                      <button
                        key={c}
                        onClick={() => handleStyleChange({ strokeColor: c })}
                        className="w-3.5 h-3.5 rounded-full border border-black/30 cursor-pointer transition-transform hover:scale-125"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
