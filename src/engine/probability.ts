import { COPIES_PER_CARD, JOKER_COUNT, RANKS, SUITS } from './deck';
import type { Card, Rank, Suit } from './deck';
import type { GameState } from './gameState';
import type { DiscardHintContext } from './melds';

export const DANGER_HAND_SIZE = 4;

export function descriptorOf(card: Card): string {
  if (card.isJoker) return 'JOKER';
  return `${card.suit}${card.rank}`;
}

export function computeSeenCounts(state: GameState): Map<string, number> {
  const seen = new Map<string, number>();
  const bump = (card: Card) => {
    const key = descriptorOf(card);
    seen.set(key, (seen.get(key) ?? 0) + 1);
  };
  for (const card of state.myHand) bump(card);
  for (const card of state.discardPileHistory) bump(card);
  for (const opponent of state.opponents) {
    for (const card of opponent.knownCards) bump(card);
  }
  return seen;
}

export interface DeadCardInfo {
  descriptor: string;
  rank?: Rank;
  suit?: Suit;
  seen: number;
  total: number;
}

export function getDeadCards(state: GameState): DeadCardInfo[] {
  const seen = computeSeenCounts(state);
  const dead: DeadCardInfo[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const descriptor = `${suit}${rank}`;
      const count = seen.get(descriptor) ?? 0;
      if (count >= COPIES_PER_CARD) {
        dead.push({ descriptor, rank, suit, seen: count, total: COPIES_PER_CARD });
      }
    }
  }
  const jokerSeen = seen.get('JOKER') ?? 0;
  if (jokerSeen >= JOKER_COUNT) {
    dead.push({ descriptor: 'JOKER', seen: jokerSeen, total: JOKER_COUNT });
  }
  return dead;
}

function remainingCopies(seen: Map<string, number>, descriptor: string, total: number): number {
  return Math.max(0, total - (seen.get(descriptor) ?? 0));
}

export function drawProbabilityCard(state: GameState, rank: Rank, suit: Suit): number {
  if (state.unknownCount <= 0) return 0;
  const remaining = remainingCopies(computeSeenCounts(state), `${suit}${rank}`, COPIES_PER_CARD);
  return remaining / state.unknownCount;
}

export function rankDrawProbability(state: GameState, rank: Rank): number {
  if (state.unknownCount <= 0) return 0;
  const seen = computeSeenCounts(state);
  let remaining = 0;
  for (const suit of SUITS) remaining += remainingCopies(seen, `${suit}${rank}`, COPIES_PER_CARD);
  return remaining / state.unknownCount;
}

export function suitDrawProbability(state: GameState, suit: Suit): number {
  if (state.unknownCount <= 0) return 0;
  const seen = computeSeenCounts(state);
  let remaining = 0;
  for (const rank of RANKS) {
    remaining += remainingCopies(seen, `${suit}${rank}`, COPIES_PER_CARD);
  }
  return remaining / state.unknownCount;
}

export function jokerDrawProbability(state: GameState): number {
  if (state.unknownCount <= 0) return 0;
  const remaining = remainingCopies(computeSeenCounts(state), 'JOKER', JOKER_COUNT);
  return remaining / state.unknownCount;
}

export interface OpponentProximity {
  opponentId: string;
  opponentName: string;
  handSize: number;
  isDanger: boolean;
}

export function closestOpponent(state: GameState): OpponentProximity | null {
  if (state.opponents.length === 0) return null;
  let closest = state.opponents[0];
  for (const opponent of state.opponents) {
    if (opponent.handSize < closest.handSize) closest = opponent;
  }
  return {
    opponentId: closest.id,
    opponentName: closest.name,
    handSize: closest.handSize,
    isDanger: closest.handSize <= DANGER_HAND_SIZE,
  };
}

export function buildDiscardContext(state: GameState): DiscardHintContext {
  let minHandSize = Number.POSITIVE_INFINITY;
  for (const opponent of state.opponents) {
    if (opponent.handSize < minHandSize) minHandSize = opponent.handSize;
  }
  const opponentKnownCards = state.opponents.flatMap((o) => o.knownCards);
  return {
    unknownCount: state.unknownCount,
    seenCounts: computeSeenCounts(state),
    opponentKnownCards,
    minOpponentHandSize: Number.isFinite(minHandSize) ? minHandSize : 99,
  };
}
