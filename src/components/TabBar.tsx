import { Hand, Percent, Users } from 'lucide-react';
import type { Tab } from '../store/useGameStore';
import { useGameStore } from '../store/useGameStore';
import { cn } from './ui';

const TABS: Array<{ id: Tab; label: string; icon: typeof Hand }> = [
  { id: 'hand', label: 'Main', icon: Hand },
  { id: 'table', label: 'Table', icon: Users },
  { id: 'odds', label: 'Probas', icon: Percent },
];

export function TabBar() {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface/95 backdrop-blur">
      <div className="flex">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
              activeTab === id ? 'text-accent' : 'text-muted',
            )}
          >
            <Icon size={22} strokeWidth={activeTab === id ? 2.4 : 1.8} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
