import { CommandPaletteModal } from './components/CommandPaletteModal';
import { DeploymentDrawer } from './components/DeploymentDrawer';
import { LayoutShell } from './components/LayoutShell';
import { AegisProvider, useAegis } from './state/AegisContext';
import { ArchitectureConsoleView } from './views/ArchitectureConsoleView';
import { CommandCenterView } from './views/CommandCenterView';
import { DeploymentHistoryView } from './views/DeploymentHistoryView';
import { MemoryVaultView } from './views/MemoryVaultView';
import { PreFlightSimulatorView } from './views/PreFlightSimulatorView';
import { TopologyGraphView } from './views/TopologyGraphView';

function AegisRouter() {
  const { activeView } = useAegis();

  return (
    <>
      {activeView === 'command-center' && <CommandCenterView />}
      {activeView === 'simulator' && <PreFlightSimulatorView />}
      {activeView === 'topology' && <TopologyGraphView />}
      {activeView === 'memory-vault' && <MemoryVaultView />}
      {activeView === 'deployments' && <DeploymentHistoryView />}
      {activeView === 'architecture' && <ArchitectureConsoleView />}
      <DeploymentDrawer />
      <CommandPaletteModal />
    </>
  );
}

export function App() {
  return (
    <AegisProvider>
      <LayoutShell>
        <AegisRouter />
      </LayoutShell>
    </AegisProvider>
  );
}

export default App;
