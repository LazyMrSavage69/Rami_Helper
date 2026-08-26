import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { cardFromId, cardLabel } from '../engine/deck';
import { expectedMyHandSize } from '../engine/gameState';
import { useGameStore } from '../store/useGameStore';
import { CardPicker } from './CardPicker';
import { PlayingCard } from './PlayingCard';
import { Button, Pill, SectionCard } from './ui';

export function HandPickerScreen() {
  const playerCount = useGameStore((s) => s.playerCount);
  const isDealer = useGameStore((s) => s.isDealer);
  const selection = useGameStore((s) => s.selection);
  const setDescriptorCount = useGameStore((s) => s.setDescriptorCount);
  const initialDiscardId = useGameStore((s) => s.initialDiscardId);
  const setInitialDiscardId = useGameStore((s) => s.setInitialDiscardId);
  const confirmHand = useGameStore((s) => s.confirmHand);
  const backToSetup = useGameStore((s) => s.backToSetup);

  const [flipOpen, setFlipOpen] = useState(false);

  const expected = expectedMyHandSize(isDealer);
  const remaining = expected - selection.length;
  const initialDiscard = initialDiscardId ? cardFromId(initialDiscardId) : undefined;

  return (
    <div className="pt-safe flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-hairline bg-bg/95 px-3 py-2 backdrop-blur">
        <button
          onClick={backToSetup}
          aria-label="Retour"
          className="flex h-11 w-11 items-center justify-center text-accent"
        >
          <ChevronLeft size={26} />
        </button>
        <div className="flex-1">
          <h1 className="text-[20px] font-semibold leading-tight">Ta main</h1>
          <p className="text-[12px] text-muted">
            {playerCount} joueurs · Distributeur : {isDealer ? 'oui' : 'non'}
          </p>
        </div>
        <Pill tone={remaining === 0 ? 'success' : 'accent'}>
          {selection.length}/{expected}
        </Pill>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-40 pt-3">
        <CardPicker
          mode="multi"
          selectedIds={selection}
          onSetCount={setDescriptorCount}
          showJokers
        />

        <SectionCard className="mt-5 overflow-hidden">
          <button
            onClick={() => setFlipOpen(!flipOpen)}
            className="flex min-h-[44px] w-full items-center justify-between px-4 py-2 text-left active:bg-bg"
          >
            <span>
              Carte retournée en début de manche
              <span className="block text-[13px] text-muted">Optionnel — améliore les probabilités</span>
            </span>
            {initialDiscard && (
              <PlayingCard card={initialDiscard} size="sm" />
            )}
          </button>
          {flipOpen && (
            <div className="border-t border-hairline p-3 pt-1">
              <CardPicker
                mode="single"
                selectedIds={initialDiscardId ? [initialDiscardId] : []}
                onPick={(id) => setInitialDiscardId(id)}
              />
            </div>
          )}
        </SectionCard>

        {selection.length > 0 && (
          <p className="mt-4 px-1 text-center text-[13px] text-muted">
            Sélection : {selection.map((id) => cardLabel(cardFromId(id)!)).join(' · ')}
          </p>
        )}
      </main>

      <footer className="pb-safe fixed inset-x-0 bottom-0 border-t border-hairline bg-surface/95 p-4 backdrop-blur">
        <Button full disabled={remaining !== 0} onClick={confirmHand}>
          {remaining === 0
            ? `Valider ma main de ${expected} cartes`
            : `Sélectionne encore ${remaining} carte${remaining > 1 ? 's' : ''}`}
        </Button>
      </footer>
    </div>
  );
}
