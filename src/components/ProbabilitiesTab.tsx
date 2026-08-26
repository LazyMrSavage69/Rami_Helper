import { useMemo, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { RANKS, SUITS, SUIT_SYMBOL } from '../engine/deck';
import type { Rank, Suit } from '../engine/deck';
import {
  DANGER_HAND_SIZE,
  closestOpponent,
  getDeadCards,
  jokerDrawProbability,
  rankDrawProbability,
  suitDrawProbability,
} from '../engine/probability';
import { useGameStore } from '../store/useGameStore';
import { SectionCard } from './ui';
import { cn } from './ui';

function ProbabilityBar({ label, value }: { label: string; value: number }) {
  const percent = Math.round(value * 100);
  return (
    <div className="flex min-h-[44px] items-center gap-3 px-1">
      <span className="w-12 shrink-0 text-[17px] font-semibold tabular-nums">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-hairline">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${Math.max(percent, value > 0 ? 2 : 0)}%` }}
        />
      </div>
      <span className="w-11 shrink-0 text-right text-[15px] tabular-nums text-muted">
        {percent}%
      </span>
    </div>
  );
}

export function ProbabilitiesTab() {
  const game = useGameStore((s) => s.game);
  const [dimension, setDimension] = useState<'ranks' | 'suits'>('ranks');

  const deadCards = useMemo(() => (game ? getDeadCards(game) : []), [game]);
  const danger = useMemo(() => (game ? closestOpponent(game) : null), [game]);

  if (!game) return null;

  return (
    <div className="flex flex-col gap-3 px-4 pb-28 pt-3">
      {danger && danger.isDanger && (
        <SectionCard className="border border-danger/30 bg-danger-soft px-4 py-3">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-danger">
            <TriangleAlert size={18} />
            {danger.opponentName} proche de sortir ({danger.handSize} cartes, seuil{' '}
            {DANGER_HAND_SIZE})
          </p>
          <p className="mt-0.5 pl-7 text-[13px] leading-snug text-danger/80">
            Évite de jeter des cartes proches de ses cartes connues.
          </p>
        </SectionCard>
      )}

      <SectionCard className="px-3 py-3">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
            Piocher une carte…
          </h2>
          <div className="flex rounded-lg bg-bg p-0.5">
            {(
              [
                ['ranks', 'Par rang'],
                ['suits', 'Par couleur'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setDimension(key)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors',
                  dimension === key ? 'bg-surface text-accent shadow-sm' : 'text-muted',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {dimension === 'ranks'
          ? RANKS.map((rank: Rank) => (
              <ProbabilityBar
                key={rank}
                label={rank}
                value={rankDrawProbability(game, rank)}
              />
            ))
          : SUITS.map((suit: Suit) => (
              <ProbabilityBar
                key={suit}
                label={`${SUIT_SYMBOL[suit]} ${suit === 'hearts' ? 'Cœur' : suit === 'diamonds' ? 'Carreau' : suit === 'clubs' ? 'Trèfle' : 'Pique'}`}
                value={suitDrawProbability(game, suit)}
              />
            ))}
        <ProbabilityBar label="✶ Joker" value={jokerDrawProbability(game)} />
        <p className="mt-2 px-1 text-[12px] leading-snug text-muted">
          Sur {game.unknownCount} cartes inconnues (pioche + mains adverses).
        </p>
      </SectionCard>

      <SectionCard className="p-3">
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Cartes mortes ({deadCards.length})
        </h2>
        {deadCards.length === 0 ? (
          <p className="px-1 py-2 text-[15px] text-muted">
            Aucune : tous les exemplaires d'aucune carte ne sont sortis.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 px-1">
            {deadCards.map((dead) => (
              <span
                key={dead.descriptor}
                className="rounded-md bg-bg px-2 py-1 text-[15px] font-semibold text-muted line-through decoration-danger decoration-2"
              >
                {dead.rank ? `${dead.rank}${SUIT_SYMBOL[dead.suit as Suit]}` : '✶'}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 px-1 text-[12px] leading-snug text-muted">
          Une carte est « morte » quand ses 2 exemplaires sont localisés (ta main, défausse,
          mains connues adverses) : inutile de l'attendre.
        </p>
      </SectionCard>
    </div>
  );
}
