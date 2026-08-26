import { describe, expect, it } from 'vitest';
import { makeDeck, type Card } from './deck';
import { findBestArrangement, generateAllValidMelds, isValidRun, isValidSet, suggestDiscard } from './melds';

const deck = makeDeck();

function byId(id: string): Card {
  const card = deck.find((c) => c.id === id);
  if (!card) throw new Error(`carte introuvable: ${id}`);
  return card;
}

function hand(...ids: string[]): Card[] {
  return ids.map(byId);
}

describe('isValidRun', () => {
  it('accepte une suite valide de même couleur', () => {
    expect(isValidRun(hand('H5-1', 'H6-1', 'H7-1'))).toBe(true);
  });

  it('refuse une suite de couleurs mélangées', () => {
    expect(isValidRun(hand('H5-1', 'D6-1', 'H7-1'))).toBe(false);
  });

  it('accepte l\'as bas et l\'as haut', () => {
    expect(isValidRun(hand('HA-1', 'H2-1', 'H3-1'))).toBe(true);
    expect(isValidRun(hand('HQ-1', 'HK-1', 'HA-1'))).toBe(true);
  });

  it('refuse une suite de 2 cartes', () => {
    expect(isValidRun(hand('H5-1', 'H6-1'))).toBe(false);
  });

  it('accepte une suite trouée complétée par un joker', () => {
    expect(isValidRun([...hand('H5-1', 'H7-1'), joker()])).toBe(true);
  });
});

function joker(): Card {
  return byId('JOKER-1');
}

describe('isValidSet', () => {
  it('accepte un brelan de rangs identiques et couleurs différentes', () => {
    expect(isValidSet(hand('H7-1', 'S7-1', 'C7-1'))).toBe(true);
  });

  it('refuse un brelan avec couleur en double', () => {
    expect(isValidSet(hand('H7-1', 'H7-2', 'S7-1'))).toBe(false);
  });

  it('accepte un carré', () => {
    expect(isValidSet(hand('H9-1', 'D9-1', 'C9-1', 'S9-1'))).toBe(true);
  });

  it('accepte un brelan avec joker comme 3e couleur', () => {
    expect(isValidSet([...hand('H7-1', 'S7-1'), joker()])).toBe(true);
  });
});

describe('generateAllValidMelds', () => {
  it('trouve une suite simple', () => {
    const melds = generateAllValidMelds(hand('H5-1', 'H6-1', 'H7-1'));
    expect(melds.length).toBeGreaterThan(0);
    expect(melds.some((m) => m.type === 'run' && m.cards.length === 3)).toBe(true);
  });
});

describe('findBestArrangement', () => {
  it('range une suite complète et ne laisse pas de deadwood', () => {
    const result = findBestArrangement(hand('H5-1', 'H6-1', 'H7-1'));
    expect(result.coveredCount).toBe(3);
    expect(result.deadwood.length).toBe(0);
    expect(result.melds[0]?.type).toBe('run');
  });

  it('utilise un joker pour compléter une combinaison', () => {
    const result = findBestArrangement([...hand('H5-1', 'H6-1'), joker()]);
    expect(result.coveredCount).toBe(3);
    expect(result.deadwood.length).toBe(0);
    expect(result.jokersUsed).toBe(1);
  });

  it('ne range rien sur une main sans combinaison', () => {
    const result = findBestArrangement(hand('H2-1', 'S9-1', 'DK-1', 'C4-1'));
    expect(result.coveredCount).toBe(0);
    expect(result.deadwood.length).toBe(4);
    expect(result.melds.length).toBe(0);
  });

  it('préfère la suite longue à deux suites qui se chevauchent', () => {
    const result = findBestArrangement(hand('H3-1', 'H4-1', 'H5-1', 'H6-1', 'H7-1'));
    expect(result.melds.length).toBe(1);
    expect(result.melds[0]?.cards.length).toBe(5);
    expect(result.coveredCount).toBe(5);
  });

  it('partitionne optimalement deux combinaisons disjointes', () => {
    const result = findBestArrangement(
      hand('H3-1', 'H4-1', 'H5-1', 'S9-1', 'D9-1', 'C9-1'),
    );
    expect(result.coveredCount).toBe(6);
    expect(result.deadwood.length).toBe(0);
  });

  it('gère les doubles exemplaires (2 jeux) sans dupliquer une couleur dans un set', () => {
    const result = findBestArrangement(hand('H7-1', 'H7-2', 'S7-1', 'D7-1'));
    expect(result.coveredCount).toBe(3);
    expect(result.melds[0]?.type).toBe('set');
  });

  it('couvre le maximum sur une main réaliste de 14 cartes', () => {
    const cards = hand(
      'H3-1', 'H4-1', 'H5-1',
      'S9-1', 'D9-1', 'C9-1',
      'CQ-1', 'CK-1', 'CA-1',
      'D2-1', 'S6-1', 'H10-1', 'JOKER-1', 'JOKER-2',
    );
    const result = findBestArrangement(cards);
    expect(result.coveredCount).toBeGreaterThanOrEqual(11);
    for (const meld of result.melds) {
      expect(meld.cards.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('suggestDiscard', () => {
  const emptyCtx = {
    unknownCount: 50,
    seenCounts: new Map<string, number>(),
    opponentKnownCards: [],
    minOpponentHandSize: 99,
  };

  it('retourne null si pas de deadwood', () => {
    expect(suggestDiscard([], emptyCtx).card).toBeNull();
  });

  it('évite de jeter une carte au fort potentiel de combinaison', () => {
    const isolated = hand('H2-1', 'S9-1', 'DK-1');
    const suggestion = suggestDiscard(isolated, emptyCtx);
    expect(suggestion.card).not.toBeNull();
    const potentials = isolated.map(
      (c) => suggestDiscard([c], emptyCtx).potential,
    );
    const minIndex = potentials.indexOf(Math.min(...potentials));
    expect(suggestion.card?.id).toBe(isolated[minIndex]?.id);
  });

  it('met en garde quand un adversaire a pris une carte de rang proche', () => {
    const ctx = {
      unknownCount: 50,
      seenCounts: new Map<string, number>(),
      opponentKnownCards: hand('H6-1'),
      minOpponentHandSize: 3,
    };
    const safe = suggestDiscard([byId('DK-1')], ctx);
    const risky = suggestDiscard([byId('H7-1')], ctx);
    expect(risky.cautions.length).toBeGreaterThan(0);
    expect(risky.potential).toBeGreaterThan(safe.potential);
  });
});
