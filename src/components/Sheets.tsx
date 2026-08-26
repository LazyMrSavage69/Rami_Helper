import { useEffect, useState } from 'react';
import { Layers, Eye } from 'lucide-react';
import { cardLabel } from '../engine/deck';
import { useGameStore } from '../store/useGameStore';
import { CardPicker } from './CardPicker';
import { PlayingCard } from './PlayingCard';
import { BottomSheet, Button, Divider, ListRow, SectionCard } from './ui';

export function OpponentTurnSheet() {
  const overlay = useGameStore((s) => s.overlay);
  const game = useGameStore((s) => s.game);
  const closeOverlay = useGameStore((s) => s.closeOverlay);
  const selectOpponent = useGameStore((s) => s.selectOpponent);
  const recordOpponentSource = useGameStore((s) => s.recordOpponentSource);
  const finishOpponentTurn = useGameStore((s) => s.finishOpponentTurn);

  const [pickedDiscard, setPickedDiscard] = useState<string | null>(null);

  useEffect(() => {
    setPickedDiscard(null);
  }, [overlay]);

  if (!game || overlay === null || overlay.kind !== 'opp-turn') return null;

  const open = true;
  const topDiscard = game.discardPileHistory.at(-1);
  const title =
    overlay.step === 'player'
      ? 'Qui a joué ?'
      : overlay.step === 'source'
        ? `${game.opponents.find((o) => o.id === overlay.playerId)?.name} — pioche`
        : `${game.opponents.find((o) => o.id === overlay.playerId)?.name} — défausse`;

  return (
    <BottomSheet open={open} onClose={closeOverlay} title={title}>
      {overlay.step === 'player' && (
        <SectionCard className="divide-y divide-hairline">
          {game.opponents.map((opponent) => (
            <ListRow
              key={opponent.id}
              label={
                <span>
                  {opponent.name}
                  <span className="block text-[13px] text-muted">
                    {opponent.handSize} cartes en main
                  </span>
                </span>
              }
              onClick={() => selectOpponent(opponent.id)}
            >
              <span className="text-[15px] font-semibold tabular-nums text-accent">
                {opponent.handSize}
              </span>
            </ListRow>
          ))}
        </SectionCard>
      )}

      {overlay.step === 'source' && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => recordOpponentSource('stock')}
            className="flex min-h-[56px] items-center gap-3 rounded-xl bg-surface px-4 py-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:bg-bg"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Layers size={20} />
            </span>
            <span>
              <span className="block text-[17px] font-semibold">Pioche cachée</span>
              <span className="text-[13px] text-muted">Carte inconnue</span>
            </span>
          </button>
          <button
            onClick={() => topDiscard && recordOpponentSource('discard-pile')}
            disabled={!topDiscard}
            className="flex min-h-[56px] items-center gap-3 rounded-xl bg-surface px-4 py-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:bg-bg disabled:opacity-40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Eye size={20} />
            </span>
            <span>
              <span className="block text-[17px] font-semibold">
                {topDiscard ? `Prend ${cardLabel(topDiscard)}` : 'Défausse vide'}
              </span>
              <span className="text-[13px] text-muted">Carte visible au sommet</span>
            </span>
          </button>
          {topDiscard && (
            <div className="flex justify-end pr-1 pt-1">
              <PlayingCard card={topDiscard} size="sm" />
            </div>
          )}
        </div>
      )}

      {overlay.step === 'discard' && (
        <div className="flex flex-col gap-4">
          <p className="px-1 text-[13px] text-muted">Quelle carte a-t-il jetée ?</p>
          <CardPicker
            mode="single"
            selectedIds={pickedDiscard ? [pickedDiscard] : []}
            onPick={setPickedDiscard}
            showJokers
          />
          <Button
            full
            disabled={!pickedDiscard}
            onClick={() => pickedDiscard && finishOpponentTurn(pickedDiscard)}
          >
            Enregistrer le tour
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}

export function ResetConfirmSheet() {
  const overlay = useGameStore((s) => s.overlay);
  const closeOverlay = useGameStore((s) => s.closeOverlay);
  const confirmResetRound = useGameStore((s) => s.confirmResetRound);

  if (!overlay || overlay.kind !== 'reset-confirm') return null;

  return (
    <BottomSheet open onClose={closeOverlay} title="Nouvelle manche ?">
      <p className="mb-4 px-1 text-[15px] leading-relaxed text-muted">
        La manche actuelle sera effacée : tu resaisiras ta main pour la donne suivante.
        La configuration (nombre de joueurs, distributeur) est conservée.
      </p>
      <Divider />
      <div className="mt-4 flex flex-col gap-2">
        <Button full variant="destructive" onClick={confirmResetRound}>
          Tout réinitialiser
        </Button>
        <Button full variant="secondary" onClick={closeOverlay}>
          Continuer la manche
        </Button>
      </div>
    </BottomSheet>
  );
}

export function MyDrawSheet() {
  const overlay = useGameStore((s) => s.overlay);
  const closeOverlay = useGameStore((s) => s.closeOverlay);
  const confirmMyHiddenDraw = useGameStore((s) => s.confirmMyHiddenDraw);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    setPicked(null);
  }, [overlay]);

  if (!overlay || overlay.kind !== 'my-draw') return null;

  return (
    <BottomSheet open onClose={closeOverlay} title="Quelle carte as-tu piochée ?">
      <CardPicker
        mode="single"
        selectedIds={picked ? [picked] : []}
        onPick={setPicked}
        showJokers
      />
      <div className="mt-4">
        <Button full disabled={!picked} onClick={() => picked && confirmMyHiddenDraw(picked)}>
          Ajouter à ma main
        </Button>
      </div>
    </BottomSheet>
  );
}
