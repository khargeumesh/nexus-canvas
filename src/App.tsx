import { ReactFlowProvider } from '@xyflow/react';
import CanvasArea from './components/CanvasArea';
import { Sidebar } from './components/Sidebar';
import { ControlPanel } from './components/ControlPanel';
import { CommandPalette } from './components/CommandPalette';
import { GraphView } from './components/GraphView';
import { useCanvasStore } from './store/useCanvasStore';

function App() {
  const isGraphMode = useCanvasStore(state => state.isGraphMode);

  return (
    <ReactFlowProvider>
      <div className="relative w-screen h-screen overflow-hidden bg-bg-app text-white select-none">
        {/* Main Canvas Workspace */}
        <CanvasArea />

        {/* Dashboard floating panels */}
        <ControlPanel />
        <Sidebar />

        {/* Command palette popup overlay */}
        <CommandPalette />

        {/* Dedicated D3 relationships network visualizer overlay */}
        {isGraphMode && <GraphView />}
      </div>
    </ReactFlowProvider>
  );
}

export default App;
