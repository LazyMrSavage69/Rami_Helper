import { describe, expect, it } from 'vitest';
import { makeDeck } from './deck';
import type { Card } from './deck';
import {
  ME,
  applyDiscard,
  applyStockDraw,
  applyTakeDiscard,
  createGameState,
  derivedUnknownCount,
  expectedMyHandSize,
  replaceMyHand,
  resetRound,
  sanityCheck,
  takeTopDiscardForMe,
} from './gameState';

const deck = makeDeck();

function myHandOf(n: number): Card[] {
  return deck.slice(0, n);
}

describe('deck', () => {
  it('contient 108 cartes uniques : 2 jeux + 4 jokers', () => {
    expect(deck.length).toBe(108);
    expect(new Set(deck.map((c) => c.id)).size).toBe(108);
    expect(deck.filter((c) => c.isJoker).length).toBe(4);
    expect(deck.filter((c) => !c.isJoker).length).toBe(104);
  });
});

describe('createGameState / intégrité', () => {
  it('initialise un état cohérent pour 4 joueurs non distributeur', () => {
    const state = createGameState(4, false, { myHand: myHandOf(14) });
    expect(state.opponents.length).toBe(3);
    expect(state.unknownCount).toBe(108 - 14);
    const sanity = sanityCheck(state);
    expect(sanity.ok).toBe(true);
    expect(sanity.expectedUnknown).toBe(sanity.actualUnknown);
  });

  it('le distributeur a 15 cartes attendues', () => {
    expect(expectedMyHandSize(true)).toBe(15);
    expect(expectedMyHandSize(false)).toBe(14);
  });

  it('intègre la défausse initiale retournée dans le calcul', () => {
    const flip = deck[100] as Card;
    const state = createGameState(3, true, { myHand: myHandOf(15), initialDiscard: flip });
    expect(state.discardPileHistory.length).toBe(1);
    expect(state.unknownCount).toBe(108 - 15 - 1);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('détecte un unknownCount falsifié', () => {
    const state = createGameState(4, false, { myHand: myHandOf(14) });
    const tampered = { ...state, unknownCount: state.unknownCount + 3 };
    const sanity = sanityCheck(tampered);
    expect(sanity.ok).toBe(false);
    expect(sanity.errors.some((e) => e.includes('unknownCount'))).toBe(true);
  });

  it('détecte une même carte présente dans deux zones', () => {
    const base = createGameState(2, false, { myHand: myHandOf(14), initialDiscard: deck[20] as Card });
    const tampered = {
      ...base,
      discardPileHistory: [base.myHand[0] as Card],
    };
    const sanity = sanityCheck(tampered);
    expect(sanity.ok).toBe(false);
    expect(sanity.errors.some((e) => e.includes('présente à la fois'))).toBe(true);
  });

  it('détecte un doublon d\'id dans la même zone', () => {
    const base = createGameState(2, false, { myHand: myHandOf(14) });
    const duplicated = base.myHand[0] as Card;
    const tampered = { ...base, myHand: [...base.myHand, duplicated] };
    expect(sanityCheck(tampered).ok).toBe(false);
  });
});

describe('événements de tour', () => {
  function seedState(): ReturnType<typeof createGameState> {
    return createGameState(3, false, {
      myHand: myHandOf(14),
      initialDiscard: deck[50] as Card,
    });
  }

  it('pioche cachée adverse : handSize +1, intégrité OK', () => {
    let state = seedState();
    state = applyStockDraw(state, 'p2');
    expect(state.opponents[0]?.handSize).toBe(15);
    expect(state.unknownCount).toBe(108 - 14 - 1);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('prise de défausse adverse : la carte devient connue et sort de la pile', () => {
    let state = seedState();
    const top = state.discardPileHistory[0] as Card;
    state = applyTakeDiscard(state, 'p3');
    expect(state.discardPileHistory.length).toBe(0);
    expect(state.opponents[1]?.knownCards.map((c) => c.id)).toContain(top.id);
    expect(state.opponents[1]?.handSize).toBe(15);
    expect(state.unknownCount).toBe(108 - 14 - 1);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('défausse adverse d\'une carte cachée puis connue : knownCards purgées', () => {
    let state = seedState();
    const top = state.discardPileHistory[0] as Card;
    state = applyTakeDiscard(state, 'p3');
    state = applyDiscard(state, 'p3', top);
    expect(state.opponents[1]?.knownCards.length).toBe(0);
    expect(state.opponents[1]?.handSize).toBe(14);
    expect(state.discardPileHistory.at(-1)?.id).toBe(top.id);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('défausse inconnue d\'un adversaire ne casse pas l\'intégrité', () => {
    let state = seedState();
    const hidden = deck[80] as Card;
    state = applyStockDraw(state, 'p2');
    state = applyDiscard(state, 'p2', hidden);
    expect(state.opponents[0]?.handSize).toBe(14);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('prendre la défausse pour soi ajoute la carte à la main', () => {
    let state = seedState();
    const top = state.discardPileHistory[0] as Card;
    state = takeTopDiscardForMe(state);
    expect(state.myHand.length).toBe(15);
    expect(state.myHand.map((c) => c.id)).toContain(top.id);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('remplacer sa main après pioche cachée recalcule unknownCount', () => {
    let state = seedState();
    state = replaceMyHand(state, [...state.myHand, deck[90] as Card]);
    expect(state.myHand.length).toBe(15);
    expect(state.unknownCount).toBe(108 - 15 - 1);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('ma défausse retire la carte de la main et alimente la pile', () => {
    let state = seedState();
    const thrown = state.myHand[3] as Card;
    state = applyDiscard(state, ME, thrown);
    expect(state.myHand.length).toBe(13);
    expect(state.discardPileHistory.at(-1)?.id).toBe(thrown.id);
    expect(sanityCheck(state).ok).toBe(true);
  });

  it('échoue proprement si la défausse est vide ou la carte absente', () => {
    const state = createGameState(2, false, { myHand: myHandOf(14) });
    expect(() => applyTakeDiscard(state, 'p2')).toThrow(/vide/);
    expect(() => applyDiscard(state, ME, deck[99] as Card)).toThrow(/absente/);
    expect(() => applyStockDraw(state, ME)).toThrow(/replaceMyHand/);
  });
});

describe('resetRound', () => {
  it('régénère un état propre en conservant la config', () => {
    let state = createGameState(4, true, { myHand: myHandOf(15) });
    state = applyStockDraw(state, 'p2');
    const fresh = resetRound(4, true, { myHand: myHandOf(15) });
    expect(fresh.opponents.length).toBe(3);
    expect(fresh.events.length).toBe(0);
    expect(fresh.discardPileHistory.length).toBe(0);
    expect(fresh.isDealer).toBe(true);
    expect(fresh.unknownCount).toBe(derivedUnknownCount(fresh.myHand, [], fresh.opponents));
    expect(sanityCheck(fresh).ok).toBe(true);
    expect(fresh).not.toBe(state);
  });
});
