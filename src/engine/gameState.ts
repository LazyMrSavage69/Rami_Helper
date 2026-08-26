import { DECK_SIZE } from './deck';
import type { Card } from './deck';

export const ME = 'me';

export interface OpponentState {
  id: string;
  name: string;
  handSize: number;
  knownCards: Card[];
}

export type EventKind = 'stock-draw' | 'take-discard' | 'discard' | 'initial-flip';

export interface GameEvent {
  seq: number;
  kind: EventKind;
  playerId: string;
  cardId?: string;
}

export interface GameState {
  playerCount: number;
  isDealer: boolean;
  myHand: Card[];
  discardPileHistory: Card[];
  unknownCount: number;
  opponents: OpponentState[];
  events: GameEvent[];
}

export interface CreateGameOptions {
  myHand?: Card[];
  initialDiscard?: Card;
}

export interface SanityResult {
  ok: boolean;
  expectedUnknown: number;
  actualUnknown: number;
  errors: string[];
}

let eventSeqCounter = 0;

function nextEventSeq(): number {
  eventSeqCounter += 1;
  return eventSeqCounter;
}

export function expectedMyHandSize(isDealer: boolean): number {
  return isDealer ? 15 : 14;
}

function assertUniqueIds(cards: Card[], zone: string, errors: string[]): void {
  const ids = new Set<string>();
  for (const card of cards) {
    if (ids.has(card.id)) errors.push(`Carte en double dans ${zone} : ${card.id}`);
    ids.add(card.id);
  }
}

export function derivedUnknownCount(
  myHand: Card[],
  discardPileHistory: Card[],
  opponents: OpponentState[],
): number {
  const knownByOpponents = opponents.reduce((acc, o) => acc + o.knownCards.length, 0);
  return DECK_SIZE - myHand.length - discardPileHistory.length - knownByOpponents;
}

export function createGameState(
  playerCount: number,
  isDealer: boolean,
  options: CreateGameOptions = {},
): GameState {
  if (playerCount < 2 || playerCount > 6) {
    throw new Error(`Nombre de joueurs invalide : ${playerCount}`);
  }
  const myHand = options.myHand ?? [];
  const expectedSize = expectedMyHandSize(isDealer);
  if (myHand.length > 0 && myHand.length !== expectedSize) {
    throw new Error(`La main doit contenir ${expectedSize} cartes (reçu : ${myHand.length})`);
  }

  const opponents: OpponentState[] = [];
  for (let i = 2; i <= playerCount; i++) {
    opponents.push({ id: `p${i}`, name: `Joueur ${i}`, handSize: 14, knownCards: [] });
  }

  const discardPileHistory = options.initialDiscard ? [options.initialDiscard] : [];

  const state: GameState = {
    playerCount,
    isDealer,
    myHand,
    discardPileHistory,
    unknownCount: derivedUnknownCount(myHand, discardPileHistory, opponents),
    opponents,
    events: [],
  };
  if (options.initialDiscard) {
    state.events.push({
      seq: nextEventSeq(),
      kind: 'initial-flip',
      playerId: 'deck',
      cardId: options.initialDiscard.id,
    });
  }
  return state;
}

export function resetRound(
  playerCount: number,
  isDealer: boolean,
  options: CreateGameOptions = {},
): GameState {
  return createGameState(playerCount, isDealer, options);
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    myHand: [...state.myHand],
    discardPileHistory: [...state.discardPileHistory],
    opponents: state.opponents.map((o) => ({ ...o, knownCards: [...o.knownCards] })),
    events: [...state.events],
  };
}

function pushEvent(state: GameState, kind: EventKind, playerId: string, cardId?: string): void {
  state.events.push({ seq: nextEventSeq(), kind, playerId, cardId });
  if (state.events.length > 100) state.events.splice(0, state.events.length - 100);
}

function findOpponent(state: GameState, playerId: string): OpponentState {
  const opponent = state.opponents.find((o) => o.id === playerId);
  if (!opponent) throw new Error(`Adversaire inconnu : ${playerId}`);
  return opponent;
}

export function applyStockDraw(state: GameState, playerId: string): GameState {
  if (playerId === ME) {
    throw new Error("Pour soi-même, utiliser replaceMyHand après avoir saisi la carte piochée");
  }
  const next = cloneState(state);
  const opponent = findOpponent(next, playerId);
  opponent.handSize += 1;
  next.unknownCount = derivedUnknownCount(next.myHand, next.discardPileHistory, next.opponents);
  pushEvent(next, 'stock-draw', playerId);
  return next;
}

export function takeTopDiscardForMe(state: GameState): GameState {
  if (state.discardPileHistory.length === 0) {
    throw new Error('La défausse est vide');
  }
  const next = cloneState(state);
  const card = next.discardPileHistory.pop() as Card;
  next.myHand.push(card);
  next.unknownCount = derivedUnknownCount(next.myHand, next.discardPileHistory, next.opponents);
  pushEvent(next, 'take-discard', ME, card.id);
  return next;
}

export function applyTakeDiscard(state: GameState, playerId: string): GameState {
  if (playerId === ME) return takeTopDiscardForMe(state);
  if (state.discardPileHistory.length === 0) {
    throw new Error('La défausse est vide');
  }
  const next = cloneState(state);
  const card = next.discardPileHistory.pop() as Card;
  const opponent = findOpponent(next, playerId);
  opponent.knownCards.push(card);
  opponent.handSize += 1;
  pushEvent(next, 'take-discard', playerId, card.id);
  return next;
}

export function replaceMyHand(state: GameState, hand: Card[]): GameState {
  const errors: string[] = [];
  assertUniqueIds(hand, 'ma main', errors);
  if (errors.length > 0) throw new Error(errors.join(' ; '));
  const minSize = expectedMyHandSize(state.isDealer);
  const maxSize = minSize + 1;
  if (hand.length < minSize || hand.length > maxSize) {
    throw new Error(`La main doit contenir ${minSize} ou ${maxSize} cartes (reçu : ${hand.length})`);
  }
  const next = cloneState(state);
  next.myHand = [...hand];
  next.unknownCount = derivedUnknownCount(next.myHand, next.discardPileHistory, next.opponents);
  return next;
}

export function applyDiscard(state: GameState, playerId: string, card: Card): GameState {
  const next = cloneState(state);
  if (playerId === ME) {
    const index = next.myHand.findIndex((c) => c.id === card.id);
    if (index === -1) throw new Error(`Carte absente de la main : ${card.id}`);
    next.myHand.splice(index, 1);
  } else {
    const opponent = findOpponent(next, playerId);
    const index = opponent.knownCards.findIndex((c) => c.id === card.id);
    if (index !== -1) opponent.knownCards.splice(index, 1);
    opponent.handSize -= 1;
    if (opponent.handSize < 0) throw new Error(`handSize négatif pour ${opponent.name}`);
  }
  next.discardPileHistory.push(card);
  next.unknownCount = derivedUnknownCount(next.myHand, next.discardPileHistory, next.opponents);
  pushEvent(next, 'discard', playerId, card.id);
  return next;
}

export function sanityCheck(state: GameState): SanityResult {
  const errors: string[] = [];

  const expectedUnknown = derivedUnknownCount(
    state.myHand,
    state.discardPileHistory,
    state.opponents,
  );
  if (expectedUnknown !== state.unknownCount) {
    errors.push(
      `unknownCount incohérent : attendu ${expectedUnknown}, trouvé ${state.unknownCount}`,
    );
  }

  const allZones: Array<[string, Card[]]> = [
    ['ma main', state.myHand],
    ['défausse', state.discardPileHistory],
    ...state.opponents.map(
      (o) => [`cartes connues de ${o.name}`, o.knownCards] as [string, Card[]],
    ),
  ];
  const globalIds = new Map<string, string>();
  for (const [zone, cards] of allZones) {
    assertUniqueIds(cards, zone, errors);
    for (const card of cards) {
      const previous = globalIds.get(card.id);
      if (previous) {
        errors.push(`Carte ${card.id} présente à la fois dans ${previous} et ${zone}`);
      } else {
        globalIds.set(card.id, zone);
      }
    }
  }

  const minSize = expectedMyHandSize(state.isDealer);
  if (state.myHand.length < minSize - 1 || state.myHand.length > minSize + 1) {
    errors.push(`Taille de main improbable : ${state.myHand.length}`);
  }
  for (const opponent of state.opponents) {
    if (opponent.handSize < 0) errors.push(`handSize négatif : ${opponent.name}`);
  }
  if (expectedUnknown < 0) errors.push('Plus de cartes connues que de cartes dans le jeu');

  return {
    ok: errors.length === 0,
    expectedUnknown,
    actualUnknown: state.unknownCount,
    errors,
  };
}
