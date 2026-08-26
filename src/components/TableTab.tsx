import { Check, RotateCcw, TriangleAlert } from 'lucide-react';
import { cardFromId, cardLabel } from '../engine/deck';
import type { GameEvent } from '../engine/gameState';
import { useGameStore } from '../store/useGameStore';
import { PlayingCard } from './PlayingCard';
import { ListRow, Pill, SectionCard } from './ui';

function lastEventLabel(events: GameEvent[], playerId: string): string | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (event.playerId === playerId) {
      if (event.kind === 'stock-draw') return 'A pioché (pioche)';
      if (event.kind === 'take-discard') {
        return `A pris ${eventLabel(event) ?? 'la défausse'}`;
      }
      if (event.kind === 'discard') return `A jeté ${eventLabel(event)}`;
    }
  }
  return null;
}

function eventLabel(event: GameEvent): string | null {
  if (!event.cardId) return null;
  const card = cardFromId(event.cardId);
  return card ? cardLabel(card) : null;
}

export function TableTab() {
  const game = useGameStore((s) => s.game);
  const sanity = useGameStore((s) => s.sanity);
  const askResetRound = useGameStore((s) => s.askResetRound);
  const backToSetup = useGameStore((s) => s.backToSetup);

  if (!game) return null;
  const recentDiscards = [...game.discardPileHistory].reverse();

  return (
    <div className="flex flex-col gap-3 px-4 pb-28 pt-3">
      <SectionCard className="divide-y divide-hairline">
        <ListRow
          label={
            <span>
              Moi
              {game.isDealer && (
                <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                  Distributeur
                </span>
              )}
            </span>
          }
        >
          <Pill tone="accent">{game.myHand.length} cartes</Pill>
        </ListRow>
        {game.opponents.map((opponent) => (
          <ListRow
            key={opponent.id}
            label={
              <span>
                {opponent.name}
                <span className="block text-[13px] text-muted">
                  {lastEventLabel(game.events, opponent.id) ?? 'Aucun tour enregistré'}
                </span>
                {opponent.knownCards.length > 0 && (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {opponent.knownCards.map((card) => (
                      <PlayingCard key={card.id} card={card} size="sm" />
                    ))}
                  </span>
                )}
              </span>
            }
          >
            <Pill tone={opponent.handSize <= 4 ? 'danger' : 'neutral'}>
              {opponent.handSize}
            </Pill>
          </ListRow>
        ))}
      </SectionCard>

      <SectionCard className="p-3">
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Défausse (sommet en premier)
        </h2>
        {recentDiscards.length === 0 ? (
          <p className="px-1 py-2 text-[15px] text-muted">Pile vide</p>
        ) : (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {recentDiscards.map((card, index) => (
              <PlayingCard key={`${card.id}-${index}`} card={card} size="sm" selected={index === 0} />
            ))}
          </div>
        )}
      </SectionCard>

      {sanity && !sanity.ok && (
        <SectionCard className="border border-danger/30 bg-danger-soft p-3">
          <p className="flex items-center gap-2 px-1 text-[15px] font-semibold text-danger">
            <TriangleAlert size={18} /> Erreur de saisie détectée
          </p>
          <ul className="mt-1 list-disc px-8 text-[13px] leading-relaxed text-danger">
            {sanity.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </SectionCard>
      )}
      {sanity && sanity.ok && (
        <p className="flex items-center justify-center gap-1 text-[13px] text-success">
          <Check size={14} /> État de la partie cohérent ({sanity.actualUnknown} cartes inconnues)
        </p>
      )}

      <SectionCard className="divide-y divide-hairline">
        <ListRow
          label={<span className="text-[17px]">Nouvelle manche</span>}
          onClick={askResetRound}
        >
          <RotateCcw size={20} className="text-muted" />
        </ListRow>
        <ListRow
          label={<span className="text-[15px] text-muted">Recommencer la configuration</span>}
          onClick={backToSetup}
        />
      </SectionCard>
    </div>
  );
}
