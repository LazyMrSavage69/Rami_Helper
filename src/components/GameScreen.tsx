import { useMemo } from 'react';
import { TriangleAlert, Undo2 } from 'lucide-react';
import { SUIT_SYMBOL, cardLabel } from '../engine/deck';
import type { Card, Rank } from '../engine/deck';
import { findBestArrangement, suggestDiscard } from '../engine/melds';
import type { Meld } from '../engine/melds';
import { buildDiscardContext, closestOpponent } from '../engine/probability';
import { expectedMyHandSize } from '../engine/gameState';
import { useGameStore } from '../store/useGameStore';
import { PlayingCard } from './PlayingCard';
import { Button, Pill, SectionCard } from './ui';

function meldTitle(meld: Meld): string {
  if (meld.type === 'run') {
    const suit = meld.cards.find((c) => !c.isJoker)?.suit;
    return `Suite ${suit ? SUIT_SYMBOL[suit] : ''}`;
  }
  const rank = (meld.cards.find((c) => !c.isJoker) as Card | undefined)?.rank as Rank;
  return `${meld.cards.length >= 4 ? 'Carré' : 'Brelan'} de ${rank}`;
}

export function GameScreen() {
  const game = useGameStore((s) => s.game);
  const discardArmed = useGameStore((s) => s.discardArmed);
  const toggleDiscardArmed = useGameStore((s) => s.toggleDiscardArmed);
  const openMyDraw = useGameStore((s) => s.openMyDraw);
  const takeTopDiscardForMe = useGameStore((s) => s.takeTopDiscardForMe);
  const myDiscard = useGameStore((s) => s.myDiscard);
  const openOpponentTurn = useGameStore((s) => s.openOpponentTurn);

  const arrangement = useMemo(
    () => (game ? findBestArrangement(game.myHand) : null),
    [game],
  );
  const suggestion = useMemo(() => {
    if (!game || arrangement === null || arrangement.deadwood.length === 0) return null;
    return suggestDiscard(arrangement.deadwood, buildDiscardContext(game));
  }, [game, arrangement]);

  if (!game || arrangement === null) return null;

  const expected = expectedMyHandSize(game.isDealer);
  const midTurn = game.myHand.length > expected;
  const topDiscard = game.discardPileHistory.at(-1);
  const danger = closestOpponent(game);

  const cautionText = (() => {
    if (!suggestion || suggestion.cautions.length === 0) return null;
    const near = suggestion.cautions.includes('run-adjacent');
    const rankMatch = suggestion.cautions.includes('rank-match');
    const who =
      danger && danger.isDanger ? danger.opponentName : 'un adversaire';
    if (danger?.isDanger) {
      return `Prudence : ${who} (${danger.handSize} cartes) pourrait attendre cette carte${near ? ' ou une carte proche' : ''}`;
    }
    if (rankMatch || near) {
      return `Attention : ${who} a récupéré une carte de ce secteur récemment`;
    }
    return null;
  })();

  const onCardTap = (card: Card) => {
    if (discardArmed) myDiscard(card.id);
  };

  const renderHandCards = (cards: Card[], suggestedId?: string | null) =>
    cards.map((card) => (
      <PlayingCard
        key={card.id}
        card={card}
        onClick={discardArmed ? () => onCardTap(card) : undefined}
        suggested={!discardArmed && !!suggestedId && card.id === suggestedId}
      />
    ));

  return (
    <div className="flex flex-col gap-3 px-4 pb-28 pt-3">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
        <Pill>Inconnues : {game.unknownCount}</Pill>
        <Pill>Défausse : {game.discardPileHistory.length}</Pill>
        <Pill>
          Ma main : {game.myHand.length}/{expected + (midTurn ? 1 : 0)}
        </Pill>
        {danger?.isDanger && (
          <Pill tone="danger">
            <TriangleAlert size={12} /> {danger.opponentName} : {danger.handSize} cartes
          </Pill>
        )}
      </div>

      {midTurn && (
        <button
          onClick={toggleDiscardArmed}
          className={`flex min-h-[44px] items-center justify-between rounded-xl px-4 py-2 text-left ${
            discardArmed ? 'bg-danger text-white' : 'bg-danger-soft text-danger'
          }`}
        >
          <span className="text-[15px] font-semibold">
            {discardArmed
              ? 'Tape la carte à jeter…'
              : `Tu as ${game.myHand.length} cartes — jette-en une`}
          </span>
          {discardArmed && (
            <span className="flex items-center gap-1 text-[13px] font-medium">
              <Undo2 size={14} /> Annuler
            </span>
          )}
        </button>
      )}

      {!midTurn && suggestion?.card && (
        <SectionCard className="flex items-center gap-3 px-4 py-3">
          <PlayingCard card={suggestion.card} suggested />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">
              Suggestion de défausse
            </p>
            <p className="truncate text-[17px] font-semibold">{cardLabel(suggestion.card)}</p>
            {cautionText && <p className="mt-0.5 text-[12px] leading-snug text-danger">{cautionText}</p>}
          </div>
        </SectionCard>
      )}

      <SectionCard className="p-3">
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Combinaisons ({arrangement.melds.length})
        </h2>
        {arrangement.melds.length === 0 ? (
          <p className="px-1 py-2 text-[15px] text-muted">
            Aucune combinaison détectée pour l'instant
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {arrangement.melds.map((meld) => (
              <div key={meld.cards.map((c) => c.id).join('|')} className="rounded-lg bg-bg/60 p-2">
                <p className="mb-1 px-1 text-[13px] font-semibold text-success">{meldTitle(meld)}</p>
                <div className="flex flex-wrap gap-1.5">{renderHandCards(meld.cards)}</div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard className="p-3">
        <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Isolées ({arrangement.deadwood.length})
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {renderHandCards(
            arrangement.deadwood,
            discardArmed ? null : suggestion?.card?.id,
          )}
        </div>
      </SectionCard>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button onClick={openMyDraw} disabled={midTurn}>
          Pioche cachée
        </Button>
        <Button
          variant="secondary"
          onClick={takeTopDiscardForMe}
          disabled={midTurn || !topDiscard}
        >
          {topDiscard ? `Prendre ${cardLabel(topDiscard)}` : 'Défausse vide'}
        </Button>
      </div>

      <Button
        full
        variant={discardArmed ? 'destructive' : 'ghost-danger'}
        onClick={toggleDiscardArmed}
        disabled={!midTurn}
      >
        {discardArmed ? 'Annuler le mode défausse' : 'Mode défausse'}
      </Button>

      <Button full variant="secondary" onClick={openOpponentTurn}>
        + Enregistrer un tour adverse
      </Button>
    </div>
  );
}
