import { ChevronRight } from 'lucide-react';
import { expectedMyHandSize } from '../engine/gameState';
import { useGameStore } from '../store/useGameStore';
import { Button, ListRow, SectionCard, Toggle } from './ui';
import { Minus, Plus } from 'lucide-react';

export function SetupScreen() {
  const playerCount = useGameStore((s) => s.playerCount);
  const isDealer = useGameStore((s) => s.isDealer);
  const setPlayerCount = useGameStore((s) => s.setPlayerCount);
  const setIsDealer = useGameStore((s) => s.setIsDealer);
  const startHandEntry = useGameStore((s) => s.startHandEntry);

  return (
    <div className="pt-safe flex min-h-dvh flex-col px-5 pb-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10">
        <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-accent text-[40px] text-white shadow-lg">
          ✶
        </div>
        <h1 className="text-[28px] font-semibold tracking-tight">Rami Assistant</h1>
        <p className="text-center text-[15px] text-muted">
          Suivi de partie en temps réel pour le Rami tunisien
        </p>
      </div>

      <SectionCard className="mb-4 divide-y divide-hairline">
        <ListRow label="Nombre de joueurs">
          <div className="flex items-center gap-3">
            <button
              aria-label="Retirer un joueur"
              onClick={() => setPlayerCount(playerCount - 1)}
              disabled={playerCount <= 2}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-bg text-ink active:bg-hairline disabled:opacity-30"
            >
              <Minus size={18} />
            </button>
            <span className="w-6 text-center text-[22px] font-semibold tabular-nums">
              {playerCount}
            </span>
            <button
              aria-label="Ajouter un joueur"
              onClick={() => setPlayerCount(playerCount + 1)}
              disabled={playerCount >= 6}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-bg text-ink active:bg-hairline disabled:opacity-30"
            >
              <Plus size={18} />
            </button>
          </div>
        </ListRow>
        <ListRow
          label={
            <span>
              Je suis distributeur
              <span className="block text-[13px] text-muted">
                15 cartes au lieu de {expectedMyHandSize(false)}
              </span>
            </span>
          }
        >
          <Toggle checked={isDealer} onChange={setIsDealer} label="Je suis distributeur" />
        </ListRow>
      </SectionCard>

      <Button full onClick={startHandEntry}>
        Commencer la partie
      </Button>

      <p className="mt-4 flex items-center justify-center gap-1 text-center text-[13px] text-muted">
        Astuce : Sur iPhone, ajoute l'app via Partager
        <ChevronRight size={14} />
        « Sur l'écran d'accueil »
      </p>
    </div>
  );
}
