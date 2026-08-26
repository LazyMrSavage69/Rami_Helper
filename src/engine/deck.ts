export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit | null;
  isJoker: boolean;
}

export const DECK_SIZE = 108;
export const COPIES_PER_CARD = 2;
export const JOKER_COUNT = 4;

export const SUIT_CODE: Record<Suit, string> = {
  hearts: 'H',
  diamonds: 'D',
  clubs: 'C',
  spades: 'S',
};

export const SUIT_SYMBOL: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const SUIT_LABEL: Record<Suit, string> = {
  hearts: 'Cœur',
  diamonds: 'Carreau',
  clubs: 'Trèfle',
  spades: 'Pique',
};

function cardId(rank: Rank, suit: Suit, copy: number): string {
  return `${SUIT_CODE[suit]}${rank}-${copy}`;
}

function jokerId(copy: number): string {
  return `JOKER-${copy}`;
}

export function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      for (let copy = 1; copy <= COPIES_PER_CARD; copy++) {
        deck.push({ id: cardId(rank, suit, copy), rank, suit, isJoker: false });
      }
    }
  }
  for (let copy = 1; copy <= JOKER_COUNT; copy++) {
    deck.push({ id: jokerId(copy), rank: 'A', suit: null, isJoker: true });
  }
  return deck;
}

const DECK_BY_ID = new Map<string, Card>(makeDeck().map((c) => [c.id, c]));

export function cardFromId(id: string): Card | undefined {
  return DECK_BY_ID.get(id);
}

export function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank);
}

export function rankValue(rank: Rank): number {
  return rankIndex(rank) + 1;
}

export function cardSortKey(card: Card): number {
  if (card.isJoker) return 4 * 13;
  const suitOrder = SUITS.indexOf(card.suit as Suit);
  return suitOrder * 13 + rankIndex(card.rank);
}

export function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => cardSortKey(a) - cardSortKey(b));
}

export function cardLabel(card: Card): string {
  if (card.isJoker) return 'Joker';
  return `${card.rank}${SUIT_SYMBOL[card.suit as Suit]}`;
}

export function cardIdParts(id: string): { descriptor: string; copy: number } {
  const sep = id.lastIndexOf('-');
  return { descriptor: id.slice(0, sep), copy: Number(id.slice(sep + 1)) };
}

export function descriptorCardId(descriptor: string, copy: number): string {
  return `${descriptor}-${copy}`;
}
