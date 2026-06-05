import { useState } from 'react';
import { 
  Plus, 
  Layers, 
  EyeOff, 
  Camera, 
  Settings, 
  Terminal,
  Grid,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';
import { toPng } from 'html-to-image';
import { saveAs } from 'file-saver';

export const ControlPanel = () => {
  const addNote = useCanvasStore(state => state.addNote);
  const settings = useCanvasStore(state => state.settings);
  const theme = useCanvasStore(state => state.settings.theme);
  const setTheme = useCanvasStore(state => state.setTheme);
  const toggleFocusMode = useCanvasStore(state => state.toggleFocusMode);
  const toggleSnapToGrid = useCanvasStore(state => state.toggleSnapToGrid);
  const isGraphMode = useCanvasStore(state => state.isGraphMode);
  const setIsGraphMode = useCanvasStore(state => state.setIsGraphMode);
  const searchQuery = useCanvasStore(state => state.searchQuery);
  const setSearchQuery = useCanvasStore(state => state.setSearchQuery);
  const setCommandPaletteOpen = useCanvasStore(state => state.setCommandPaletteOpen);
  const clearWorkspace = useCanvasStore(state => state.clearWorkspace);

  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);

  // Capture canvas element and download as PNG
  const captureCanvas = () => {
    const rfViewport = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!rfViewport) return;

    // Custom stylings during capture
    toPng(rfViewport, {
      backgroundColor: '#0A0A0A',
      width: rfViewport.offsetWidth,
      height: rfViewport.offsetHeight,
      style: {
        transform: 'scale(1)',
        transformOrigin: 'top left',
      }
    })
      .then((dataUrl) => {
        saveAs(dataUrl, `nexus-canvas-export-${Date.now()}.png`);
      })
      .catch((error) => {
        console.error('oops, something went wrong with canvas image export!', error);
      });
  };

  const handleAddTemplate = (type: string) => {
    // Spawn note in the center area
    addNote(100, 100, type);
    setShowTemplateMenu(false);
  };

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-[#151515]/80 backdrop-blur-md border border-white/5 rounded-xl px-4 py-2.5 shadow-2xl transition-all duration-300 pointer-events-auto">
      {/* Brand logo */}
      <div className="flex items-center gap-1.5 border-r border-white/10 pr-3 mr-1">
        <div className="w-5 h-5 rounded-md bg-gradient-to-br from-primary-app to-accent-app flex items-center justify-center text-[10px] font-bold text-white shadow-lg shadow-primary-app/20">
          N
        </div>
        <span className="text-xs font-bold tracking-widest text-white uppercase hidden md:inline">
          Nexus
        </span>
      </div>

      {/* Global Search */}
      <input
        type="text"
        value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)}
        placeholder="Search notes, tags..."
        className="w-[200px] bg-white/5 border border-white/5 rounded-lg px-3 py-1 text-xs focus:outline-none focus:border-primary-app text-white placeholder-white/30"
      />

      {/* Action Buttons */}
      <div className="flex items-center gap-1 border-l border-white/10 pl-3">
        {/* Add Note Button */}
        <button
          onClick={() => addNote(50, 50)}
          className="p-1.5 rounded-lg hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-semibold"
          title="New Note (N)"
        >
          <Plus className="w-4 h-4 text-primary-app" />
          <span className="hidden lg:inline text-white">Add Note</span>
        </button>

        {/* Template Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowTemplateMenu(!showTemplateMenu)}
            className="p-1.5 rounded-lg hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer flex items-center gap-0.5 text-[11px] font-semibold"
            title="Templates"
          >
            <Layers className="w-3.5 h-3.5" />
            <ChevronDown className="w-3 h-3" />
          </button>
          {showTemplateMenu && (
            <div className="absolute top-full mt-2 left-0 w-[160px] bg-[#151515] border border-white/10 rounded-lg shadow-2xl p-1.5 flex flex-col gap-1 z-50">
              <span className="text-[9px] font-bold uppercase tracking-wider text-color-secondary px-2 py-1">Templates</span>
              <button 
                onClick={() => handleAddTemplate('zettelkasten')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-primary-app/10 hover:text-primary-app transition-colors text-white cursor-pointer"
              >
                Zettelkasten
              </button>
              <button 
                onClick={() => handleAddTemplate('mindmap')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-primary-app/10 hover:text-primary-app transition-colors text-white cursor-pointer"
              >
                Mind Map
              </button>
              <button 
                onClick={() => handleAddTemplate('project')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-primary-app/10 hover:text-primary-app transition-colors text-white cursor-pointer"
              >
                Project Plan
              </button>
              <button 
                onClick={() => handleAddTemplate('study')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-primary-app/10 hover:text-primary-app transition-colors text-white cursor-pointer"
              >
                Study Notes
              </button>
              <button 
                onClick={() => handleAddTemplate('brainstorm')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-primary-app/10 hover:text-primary-app transition-colors text-white cursor-pointer"
              >
                Brainstorming
              </button>
              <button 
                onClick={() => handleAddTemplate('daily')}
                className="w-full text-left text-[11px] px-2 py-1.5 rounded hover:bg-accent-app/10 hover:text-accent-app transition-colors text-white cursor-pointer font-semibold border-t border-white/5 mt-1"
              >
                Daily Note
              </button>
            </div>
          )}
        </div>

        {/* Toggle Graph Mode */}
        <button
          onClick={() => setIsGraphMode(!isGraphMode)}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isGraphMode ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'hover:bg-white/5 text-color-secondary hover:text-white'
          }`}
          title="Toggle Graph Mode"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        {/* Focus Mode */}
        <button
          onClick={toggleFocusMode}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            settings.focusMode ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'hover:bg-white/5 text-color-secondary hover:text-white'
          }`}
          title="Toggle Focus Mode"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>

        {/* Capture Image */}
        <button
          onClick={captureCanvas}
          className="p-1.5 rounded-lg hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
          title="Export Canvas to PNG"
        >
          <Camera className="w-3.5 h-3.5" />
        </button>

        {/* Command Palette tip */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="p-1.5 rounded-lg hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer hidden md:flex items-center gap-1 text-[10px] font-mono border border-white/5"
          title="Command Palette"
        >
          <Terminal className="w-3 h-3" />
          <span>Ctrl+K</span>
        </button>

        {/* Settings Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowSettingsMenu(!showSettingsMenu)}
            className="p-1.5 rounded-lg hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
            title="Settings"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          {showSettingsMenu && (
            <div className="absolute top-full mt-2 right-0 w-[180px] bg-[#151515] border border-white/10 rounded-lg shadow-2xl p-2.5 flex flex-col gap-2 z-50">
              <span className="text-[9px] font-bold uppercase tracking-wider text-color-secondary border-b border-white/5 pb-1">Canvas settings</span>
              
              {/* Snap to Grid */}
              <button 
                onClick={toggleSnapToGrid}
                className="w-full flex justify-between items-center text-[11px] py-1 text-white hover:text-primary-app text-left cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Grid className="w-3 h-3 text-color-secondary" />
                  Snap to Grid
                </span>
                <span className={`w-6 h-3 rounded-full transition-colors relative ${settings.snapToGrid ? 'bg-primary-app' : 'bg-white/10'}`}>
                  <span className={`w-2.5 h-2.5 rounded-full bg-white absolute top-[1px] transition-transform ${settings.snapToGrid ? 'translate-x-3' : 'translate-x-0.5'}`} />
                </span>
              </button>

              {/* Theme Settings */}
              <div className="flex flex-col gap-1.5 mt-1">
                <span className="text-[8px] font-bold uppercase tracking-wider text-color-secondary">Visual Theme</span>
                <div className="flex gap-1">
                  {['dark', 'midnight', 'cyberpunk'].map(t => (
                    <button
                      key={t}
                      onClick={() => setTheme(t as any)}
                      className={`text-[9px] px-1.5 py-0.5 rounded capitalize flex-grow font-semibold cursor-pointer ${
                        theme === t ? 'bg-primary-app/20 text-primary-app border border-primary-app/30' : 'bg-white/5 text-color-secondary hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Danger Actions */}
              <button 
                onClick={() => {
                  if (confirm('Are you sure you want to delete all notes? This cannot be undone.')) {
                    clearWorkspace();
                    setShowSettingsMenu(false);
                  }
                }}
                className="w-full text-left text-[10px] text-red-400 hover:text-red-300 font-bold border-t border-white/5 pt-2 mt-1 cursor-pointer"
              >
                Reset Workspace
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
