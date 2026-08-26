import { RANKS, SUITS, rankIndex } from './deck';
import type { Card, Rank, Suit } from './deck';

const SUIT_LIST: Suit[] = [...SUITS];

export type MeldType = 'run' | 'set';

export interface Meld {
  type: MeldType;
  cards: Card[];
  jokersUsed: number;
}

export interface Arrangement {
  melds: Meld[];
  deadwood: Card[];
  coveredCount: number;
  jokersUsed: number;
}

export interface DiscardHintContext {
  unknownCount: number;
  seenCounts: Map<string, number>;
  opponentKnownCards: Card[];
  minOpponentHandSize: number;
}

export interface DiscardSuggestion {
  card: Card | null;
  potential: number;
  cautions: string[];
}

function realCards(cards: Card[]): Card[] {
  return cards.filter((c) => !c.isJoker);
}

function jokerCards(cards: Card[]): Card[] {
  return cards.filter((c) => c.isJoker);
}

function fitsWindow(sortedIdxs: number[], total: number): boolean {
  const minIdx = sortedIdxs[0];
  const maxIdx = sortedIdxs[sortedIdxs.length - 1];
  if (maxIdx - minIdx + 1 > total) return false;
  const lo = Math.max(0, maxIdx - total + 1);
  const hi = Math.min(minIdx, 13 - total + 1);
  return lo <= hi;
}

export function isValidRun(cards: Card[]): boolean {
  const reals = realCards(cards);
  if (cards.length < 3 || cards.length > 13) return false;
  if (reals.length === 0) return false;
  const suit = reals[0].suit;
  if (suit === null || reals.some((c) => c.suit !== suit)) return false;
  const idxs = [...new Set(reals.map((c) => rankIndex(c.rank)))];
  if (idxs.length !== reals.length) return false;
  idxs.sort((a, b) => a - b);
  if (fitsWindow(idxs, cards.length)) return true;
  const high = idxs.map((i) => (i === 0 ? 13 : i)).sort((a, b) => a - b);
  return fitsWindow(high, cards.length);
}

export function isValidSet(cards: Card[]): boolean {
  const reals = realCards(cards);
  if (cards.length < 3 || cards.length > 4) return false;
  if (reals.length === 0) return false;
  const rank = reals[0].rank;
  if (reals.some((c) => c.rank !== rank)) return false;
  const suits = new Set(reals.map((c) => c.suit));
  if (suits.size !== reals.length) return false;
  return suits.size + jokerCards(cards).length === cards.length;
}

export function isValidMeld(cards: Card[], type?: MeldType): boolean {
  if (type === 'run') return isValidRun(cards);
  if (type === 'set') return isValidSet(cards);
  return isValidRun(cards) || isValidSet(cards);
}

function combinations<T>(items: T[], k: number): T[][] {
  const result: T[][] = [];
  const current: T[] = [];
  const walk = (start: number) => {
    if (current.length === k) {
      result.push([...current]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      current.push(items[i]);
      walk(i + 1);
      current.pop();
    }
  };
  walk(0);
  return result;
}

export function generateAllValidMelds(hand: Card[]): Meld[] {
  const melds: Meld[] = [];
  const jokers = hand.filter((c) => c.isJoker);
  const reals = hand.filter((c) => !c.isJoker);

  const byRank = new Map<Rank, Card[]>();
  for (const card of reals) {
    const list = byRank.get(card.rank);
    if (list) list.push(card);
    else byRank.set(card.rank, [card]);
  }
  for (const group of byRank.values()) {
    const onePerSuit = new Map<Suit, Card>();
    for (const card of group) {
      const suit = card.suit as Suit;
      if (!onePerSuit.has(suit)) onePerSuit.set(suit, card);
    }
    const entries = [...onePerSuit.entries()];
    for (let size = 3; size <= 4; size++) {
      const maxReal = Math.min(size, entries.length);
      const minReal = Math.max(size - jokers.length, 1);
      for (let realCount = maxReal; realCount >= minReal; realCount--) {
        for (const combo of combinations(entries, realCount)) {
          melds.push({
            type: 'set',
            cards: [...combo.map(([, card]) => card), ...jokers.slice(0, size - realCount)],
            jokersUsed: size - realCount,
          });
        }
      }
    }
  }

  const bySuit = new Map<Suit, Map<number, Card>>();
  for (const card of reals) {
    const suit = card.suit as Suit;
    let map = bySuit.get(suit);
    if (!map) {
      map = new Map<number, Card>();
      bySuit.set(suit, map);
    }
    const idx = rankIndex(card.rank);
    if (!map.has(idx)) map.set(idx, card);
  }
  for (const suitMap of bySuit.values()) {
    for (let len = 3; len <= 13; len++) {
      for (let start = 0; start + len <= 14; start++) {
        const realCardsInWindow: Card[] = [];
        let missing = 0;
        for (let idx = start; idx < start + len; idx++) {
          const card = suitMap.get(idx === 13 ? 0 : idx);
          if (card) realCardsInWindow.push(card);
          else missing++;
        }
        if (realCardsInWindow.length === 0) continue;
        if (realCardsInWindow.length !== new Set(realCardsInWindow.map((c) => c.id)).size) continue;
        if (missing > jokers.length) continue;
        melds.push({
          type: 'run',
          cards: [...realCardsInWindow, ...jokers.slice(0, missing)],
          jokersUsed: missing,
        });
      }
    }
  }

  return melds;
}

function popcount(mask: number): number {
  let count = 0;
  while (mask) {
    mask &= mask - 1;
    count++;
  }
  return count;
}

const MASK_STRIDE = 32768;

export function findBestArrangement(hand: Card[]): Arrangement {
  if (hand.length > 26) {
    throw new Error(`findBestArrangement supporte au plus 26 cartes (reçu: ${hand.length})`);
  }

  const candidates = generateAllValidMelds(hand);
  const idToBit = new Map<string, number>();
  hand.forEach((card, i) => idToBit.set(card.id, i));

  const decorated = candidates.map((meld) => ({
    meld,
    mask: meld.cards.reduce((acc, c) => acc | (1 << (idToBit.get(c.id) as number)), 0),
  }));
  decorated.sort(
    (a, b) =>
      b.meld.cards.length - a.meld.cards.length || a.meld.jokersUsed - b.meld.jokersUsed,
  );

  const n = decorated.length;
  const masks = decorated.map((d) => d.mask);
  const sizes = decorated.map((d) => d.meld.cards.length);
  const jokerCosts = decorated.map((d) => d.meld.jokersUsed);
  const suffixSizes = new Array<number>(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) suffixSizes[i] = suffixSizes[i + 1] + sizes[i];

  let bestIndices: number[] = [];
  let bestCovered = 0;
  let bestJokers = Number.POSITIVE_INFINITY;

  const visited = new Set<number>();

  const dfs = (
    i: number,
    usedMask: number,
    covered: number,
    jokers: number,
    chosen: number[],
  ): void => {
    if (covered > bestCovered || (covered === bestCovered && jokers < bestJokers)) {
      bestCovered = covered;
      bestJokers = jokers;
      bestIndices = [...chosen];
    }
    if (i >= n) return;
    const upperBound = covered + suffixSizes[i];
    if (upperBound < bestCovered || (upperBound === bestCovered && jokers >= bestJokers)) return;
    const key = i * MASK_STRIDE + usedMask;
    if (visited.has(key)) return;
    visited.add(key);

    dfs(i + 1, usedMask, covered, jokers, chosen);

    const meldMask = masks[i];
    if ((meldMask & usedMask) === 0) {
      chosen.push(i);
      dfs(i + 1, usedMask | meldMask, covered + sizes[i], jokers + jokerCosts[i], chosen);
      chosen.pop();
    }
  };

  dfs(0, 0, 0, 0, []);

  const bitToCard = new Map<number, Card>();
  hand.forEach((card, i) => bitToCard.set(1 << i, card));

  const melds: Meld[] = [];
  const coveredIds = new Set<string>();
  for (const idx of bestIndices) {
    const source = decorated[idx].meld;
    for (const card of source.cards) coveredIds.add(card.id);
    melds.push(source);
  }

  melds.sort(
    (a, b) =>
      b.cards.length - a.cards.length ||
      a.type.localeCompare(b.type) ||
      (a.cards[0]?.id ?? '').localeCompare(b.cards[0]?.id ?? ''),
  );
  const deadwood = hand.filter((c) => !coveredIds.has(c.id));
  return {
    melds,
    deadwood,
    coveredCount: popcount(bestIndices.reduce((acc, i) => acc | masks[i], 0)),
    jokersUsed: melds.reduce((acc, m) => acc + m.jokersUsed, 0),
  };
}

function remainingProbability(ctx: DiscardHintContext, rank: Rank, suit: Suit): number {
  const seen = ctx.seenCounts.get(`${suit}${rank}`) ?? 0;
  const remaining = Math.max(0, 2 - seen);
  if (ctx.unknownCount <= 0) return 0;
  return remaining / ctx.unknownCount;
}

function improvementPotential(card: Card, ctx: DiscardHintContext): number {
  if (card.isJoker) return 1;
  const p = (rank: Rank, suit: Suit) => remainingProbability(ctx, rank, suit);

  const otherSuits = SUIT_LIST.filter((s) => s !== card.suit);
  const others = otherSuits
    .map((s) => p(card.rank, s))
    .sort((a, b) => b - a);
  const setScore = others[0] + 0.6 * (others[1] ?? 0);

  const idx = rankIndex(card.rank);
  const sameSuit = card.suit as Suit;
  const near = (delta: number): number => {
    const targetIdx = idx + delta;
    if (targetIdx < 0) return delta === -1 ? p('K', sameSuit) : 0;
    if (targetIdx > 12) return delta === 1 ? p('A', sameSuit) : 0;
    return p(RANKS[targetIdx], sameSuit);
  };
  const runScore =
    0.8 * (near(-1) + near(1)) +
    0.35 * (near(-2) + near(2)) +
    0.5 * (near(-1) * near(1));

  return Math.min(0.98, Math.max(setScore, runScore));
}

export function suggestDiscard(deadwood: Card[], ctx: DiscardHintContext): DiscardSuggestion {
  if (deadwood.length === 0) return { card: null, potential: 0, cautions: [] };

  const dangerMode = ctx.minOpponentHandSize <= 4;

  let best: DiscardSuggestion | null = null;
  for (const card of deadwood) {
    const potential = improvementPotential(card, ctx);
    const cautions: string[] = [];
    let penalty = 0;
    for (const known of ctx.opponentKnownCards) {
      if (known.isJoker || card.isJoker) continue;
      if (known.suit === card.suit) {
        const delta = Math.abs(rankIndex(known.rank) - rankIndex(card.rank));
        if (known.rank === card.rank) {
          cautions.push('rank-match');
          penalty += 0.25;
        } else if (delta <= 1) {
          cautions.push('run-adjacent');
          penalty += 0.2;
        }
      }
    }
    if (dangerMode && cautions.length > 0) penalty *= 2;
    const score = potential + Math.min(penalty, 0.9);
    if (!best || score < best.potential) {
      best = { card, potential: score, cautions };
    }
  }
  return best as DiscardSuggestion;
}
