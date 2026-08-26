import { create } from 'zustand';
import { cardFromId, cardIdParts, descriptorCardId, sortCards } from '../engine/deck';
import type { Card } from '../engine/deck';
import {
  applyDiscard,
  applyStockDraw,
  applyTakeDiscard,
  createGameState,
  expectedMyHandSize,
  replaceMyHand,
  sanityCheck,
  takeTopDiscardForMe,
} from '../engine/gameState';
import type { GameState, SanityResult } from '../engine/gameState';

export type Phase = 'setup' | 'handEntry' | 'playing';
export type Tab = 'hand' | 'table' | 'odds';

export type Overlay =
  | { kind: 'my-draw' }
  | { kind: 'opp-turn'; step: 'player' }
  | { kind: 'opp-turn'; step: 'source'; playerId: string }
  | { kind: 'opp-turn'; step: 'discard'; playerId: string }
  | { kind: 'reset-confirm' };

export interface Toast {
  id: number;
  message: string;
  kind: 'info' | 'success' | 'error';
}

let toastSeq = 0;

interface GameStore {
  phase: Phase;
  playerCount: number;
  isDealer: boolean;

  selection: string[];
  initialDiscardId: string | null;

  game: GameState | null;
  sanity: SanityResult | null;

  activeTab: Tab;
  overlay: Overlay | null;
  discardArmed: boolean;
  toasts: Toast[];

  setPlayerCount: (n: number) => void;
  setIsDealer: (v: boolean) => void;
  startHandEntry: () => void;

  toggleSelectionCard: (id: string) => void;
  setDescriptorCount: (descriptor: string, count: number) => void;
  clearSelection: () => void;
  pickSingleCard: (id: string) => void;
  setInitialDiscardId: (id: string | null) => void;
  confirmHand: () => void;

  openMyDraw: () => void;
  confirmMyHiddenDraw: (cardId: string) => void;
  takeTopDiscardForMe: () => void;
  toggleDiscardArmed: () => void;
  myDiscard: (cardId: string) => void;

  openOpponentTurn: () => void;
  selectOpponent: (playerId: string) => void;
  recordOpponentSource: (source: 'stock' | 'discard-pile') => void;
  finishOpponentTurn: (cardId: string) => void;

  askResetRound: () => void;
  confirmResetRound: () => void;
  backToSetup: () => void;

  setActiveTab: (tab: Tab) => void;
  closeOverlay: () => void;
  pushToast: (message: string, kind?: Toast['kind']) => void;
  dismissToast: (id: number) => void;
}

function commit(
  state: GameStore,
  transform: (game: GameState) => GameState,
): Partial<GameStore> {
  if (!state.game) return {};
  const game = transform(state.game);
  try {
    return { game, sanity: sanityCheck(game) };
  } catch {
    return { game, sanity: { ok: false, expectedUnknown: game.unknownCount, actualUnknown: game.unknownCount, errors: ['État incohérent'] } };
  }
}

export const useGameStore = create<GameStore>()((set, get) => ({
  phase: 'setup',
  playerCount: 4,
  isDealer: false,

  selection: [],
  initialDiscardId: null,

  game: null,
  sanity: null,

  activeTab: 'hand',
  overlay: null,
  discardArmed: false,
  toasts: [],

  setPlayerCount: (n) => set({ playerCount: Math.min(6, Math.max(2, n)) }),
  setIsDealer: (v) => set({ isDealer: v }),

  startHandEntry: () =>
    set({
      phase: 'handEntry',
      selection: [],
      initialDiscardId: null,
      game: null,
      sanity: null,
      overlay: null,
      discardArmed: false,
    }),

  toggleSelectionCard: (id) =>
    set((state) => {
      const selection = state.selection.includes(id)
        ? state.selection.filter((c) => c !== id)
        : [...state.selection, id];
      return { selection };
    }),

  setDescriptorCount: (descriptor, count) =>
    set((state) => {
      const kept = state.selection.filter((id) => cardIdParts(id).descriptor !== descriptor);
      for (let copy = 1; copy <= count; copy++) {
        kept.push(descriptorCardId(descriptor, copy));
      }
      return { selection: kept };
    }),

  clearSelection: () => set({ selection: [] }),

  pickSingleCard: (id) => set({ initialDiscardId: id }),

  setInitialDiscardId: (id) => set({ initialDiscardId: id }),

  confirmHand: () => {
    const { playerCount, isDealer, selection, initialDiscardId } = get();
    const expected = expectedMyHandSize(isDealer);
    if (selection.length !== expected) {
      get().pushToast(`Sélectionne exactement ${expected} cartes`, 'error');
      return;
    }
    const cards: Card[] = sortCards(selection.map((id) => cardFromId(id)).filter((c) => !!c));
    const initialDiscard = initialDiscardId ? cardFromId(initialDiscardId) : undefined;
    try {
      const game = createGameState(playerCount, isDealer, { myHand: cards, initialDiscard });
      set({
        phase: 'playing',
        game,
        sanity: sanityCheck(game),
        activeTab: 'hand',
        overlay: null,
        discardArmed: false,
      });
    } catch (error) {
      get().pushToast(error instanceof Error ? error.message : 'Erreur de saisie', 'error');
    }
  },

  openMyDraw: () => set({ overlay: { kind: 'my-draw' } }),

  confirmMyHiddenDraw: (cardId) => {
    const card = cardFromId(cardId);
    if (!card || !get().game) return;
    set((state) => commit(state, (game) => replaceMyHand(game, [...game.myHand, card])));
    set({ overlay: null, discardArmed: true });
    get().pushToast('Carte ajoutée — tape une carte pour la jeter', 'info');
  },

  takeTopDiscardForMe: () => {
    try {
      set((state) => commit(state, (game) => takeTopDiscardForMe(game)));
      set({ discardArmed: true });
      get().pushToast('Défausse prise — tape une carte pour la jeter', 'info');
    } catch (error) {
      get().pushToast(error instanceof Error ? error.message : 'Erreur', 'error');
    }
  },

  toggleDiscardArmed: () => set((state) => ({ discardArmed: !state.discardArmed })),

  myDiscard: (cardId) => {
    const card = cardFromId(cardId);
    if (!card) return;
    try {
      set((state) => commit(state, (game) => applyDiscard(game, 'me', card)));
      set({ discardArmed: false });
      get().pushToast('Carte jetée', 'success');
    } catch (error) {
      get().pushToast(error instanceof Error ? error.message : 'Erreur', 'error');
    }
  },

  openOpponentTurn: () => set({ overlay: { kind: 'opp-turn', step: 'player' } }),

  selectOpponent: (playerId) => set({ overlay: { kind: 'opp-turn', step: 'source', playerId } }),

  recordOpponentSource: (source) => {
    const overlay = get().overlay;
    if (!overlay || overlay.kind !== 'opp-turn' || overlay.step !== 'source') return;
    const playerId = overlay.playerId;
    try {
      set((state) =>
        commit(state, (game) =>
          source === 'stock'
            ? applyStockDraw(game, playerId)
            : applyTakeDiscard(game, playerId),
        ),
      );
      set({ overlay: { kind: 'opp-turn', step: 'discard', playerId } });
    } catch (error) {
      get().pushToast(error instanceof Error ? error.message : 'Erreur', 'error');
    }
  },

  finishOpponentTurn: (cardId) => {
    const overlay = get().overlay;
    if (!overlay || overlay.kind !== 'opp-turn' || overlay.step !== 'discard') return;
    const card = cardFromId(cardId);
    if (!card) return;
    try {
      set((state) => commit(state, (game) => applyDiscard(game, overlay.playerId, card)));
      set({ overlay: null });
      get().pushToast('Tour adverse enregistré', 'success');
    } catch (error) {
      get().pushToast(error instanceof Error ? error.message : 'Erreur', 'error');
    }
  },

  askResetRound: () => set({ overlay: { kind: 'reset-confirm' } }),

  confirmResetRound: () => {
    const { playerCount, isDealer } = get();
    set({
      phase: 'handEntry',
      playerCount,
      isDealer,
      selection: [],
      initialDiscardId: null,
      game: null,
      sanity: null,
      overlay: null,
      discardArmed: false,
      activeTab: 'hand',
    });
    get().pushToast('Nouvelle manche — saisis ta main', 'info');
  },

  backToSetup: () =>
    set({
      phase: 'setup',
      game: null,
      sanity: null,
      selection: [],
      initialDiscardId: null,
      overlay: null,
      discardArmed: false,
    }),

  setActiveTab: (tab) => set({ activeTab: tab, discardArmed: false }),
  closeOverlay: () => set({ overlay: null, discardArmed: false }),

  pushToast: (message, kind = 'info') => {
    toastSeq += 1;
    const id = toastSeq;
    set((state) => ({ toasts: [...state.toasts, { id, message, kind }] }));
    setTimeout(() => get().dismissToast(id), 2600);
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
