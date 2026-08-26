import { X } from 'lucide-react';
import { GameScreen } from './components/GameScreen';
import { HandPickerScreen } from './components/HandPickerScreen';
import { ProbabilitiesTab } from './components/ProbabilitiesTab';
import { SetupScreen } from './components/SetupScreen';
import { MyDrawSheet, OpponentTurnSheet, ResetConfirmSheet } from './components/Sheets';
import { TableTab } from './components/TableTab';
import { TabBar } from './components/TabBar';
import { cn } from './components/ui';
import { useGameStore } from './store/useGameStore';

function Toasts() {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-6">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          onClick={() => dismissToast(toast.id)}
          className={cn(
            'animate-toast-in pointer-events-auto max-w-full rounded-full px-4 py-2.5 text-[14px] font-medium text-white shadow-lg',
            toast.kind === 'error' && 'bg-danger',
            toast.kind === 'success' && 'bg-success',
            toast.kind === 'info' && 'bg-ink/90',
          )}
        >
          <span className="flex items-center gap-2">
            {toast.message}
            <X size={14} className="opacity-60" />
          </span>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const activeTab = useGameStore((s) => s.activeTab);

  if (phase === 'setup') return <SetupScreen />;
  if (phase === 'handEntry') return <HandPickerScreen />;

  return (
    <div className="pt-safe min-h-dvh">
      <main>
        {activeTab === 'hand' && <GameScreen />}
        {activeTab === 'table' && <TableTab />}
        {activeTab === 'odds' && <ProbabilitiesTab />}
      </main>
      <TabBar />
      <MyDrawSheet />
      <OpponentTurnSheet />
      <ResetConfirmSheet />
      <Toasts />
    </div>
  );
}
