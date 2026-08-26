# Logique métier — le "brain" de Rami Assistant

Tout ce fichier décrit doit vivre dans `src/engine/`, en TypeScript pur (aucune dépendance UI), pour rester testable unitairement.

## 1. Modèle de données

```ts
type Suit = "hearts" | "diamonds" | "clubs" | "spades";
type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

interface Card {
  id: string;        // ex: "H7-1" ou "H7-2" pour distinguer les 2 exemplaires (2 jeux)
  rank: Rank;
  suit: Suit;
  isJoker: boolean;
}

interface GameState {
  playerCount: number;
  isDealer: boolean;
  myHand: Card[];                    // 14 ou 15 cartes
  discardPileHistory: Card[];        // toutes les cartes jetées, dans l'ordre, dernière = sommet
  unknownCount: number;              // cartes non localisées = pioche + mains adverses
  opponents: OpponentState[];
}

interface OpponentState {
  id: string;             // "Joueur 2", etc.
  handSize: number;       // évolue : +1 à chaque pioche, -1 à chaque défausse
  knownCards: Card[];     // cartes qu'on sait qu'il a récupérées depuis la défausse (donc visibles)
}
```

Le deck complet (108 cartes : 2× 52 + jokers) est généré une fois au démarrage (`deck.ts`), et sert de référence pour calculer ce qui est "vu" vs "inconnu".

## 2. Suivi d'état (à chaque événement de tour)

Deux types d'événements à enregistrer, pour l'utilisateur ET pour chaque adversaire :

- **Pioche depuis la pioche (cachée)** : `unknownCount -= 1`, `opponent.handSize += 1`. Carte non identifiée.
- **Pioche depuis la défausse (visible)** : on sait exactement quelle carte est prise → elle sort de `discardPileHistory` (sommet) et devient une `knownCard` de ce joueur. `opponent.handSize += 1`.
- **Défausse d'un joueur** : `discardPileHistory.push(card)`, `opponent.handSize -= 1` (ou `myHand` si c'est l'utilisateur). Si cette carte faisait partie des `knownCards` de ce joueur, on la retire de sa liste.

Règle d'intégrité : à tout moment, `unknownCount = 108 - myHand.length - discardPileHistory.length - somme(opponents.knownCards.length)`. Utile comme vérification (sanity check) après chaque saisie, pour détecter une erreur de saisie utilisateur.

## 3. Calcul de probabilités

Objectif : aider à décider quoi garder/jeter.

- **Cartes "mortes"** : pour un rang+couleur donné, s'il existe 2 exemplaires (2 jeux) et que les deux sont déjà vus (dans `myHand`, `discardPileHistory`, ou `knownCards` adverses), alors cette carte est **morte** : inutile d'espérer la piocher, et toute suite qui en dépendait doit être réévaluée.
- **Probabilité de piocher une carte utile** : pour une carte cible (ex. "un 7 pour compléter mon brelan"), compter combien d'exemplaires restent inconnus (`nb_exemplaires_restants`), puis `p = nb_exemplaires_restants / unknownCount`.
- **Probabilité par tour avant qu'un adversaire ne "sorte"** : approximation simple pour le MVP à partir de `handSize` le plus bas côté adversaires (celui qui a le moins de cartes est le plus proche de sortir) — affichage d'alerte plutôt qu'un calcul probabiliste complexe.
- **Cartes surveillées** : si une carte que l'utilisateur s'apprête à jeter a déjà été piochée dans la défausse par un adversaire pour un rang/couleur proche (pattern simple : l'adversaire a pris une carte de même couleur récemment), suggérer la prudence. Heuristique simple, pas de vraie IA de lecture de jeu pour le MVP.

## 4. Algorithme d'arrangement optimal de la main

But : décomposer les N cartes de la main en un ensemble de combinaisons (suites/brelans) qui maximise le nombre de cartes "rangées", en minimisant les cartes isolées ("deadwood"), et en indiquant la meilleure carte à jeter.

### Approche recommandée
1. **Regrouper par couleur** pour chercher les suites (séquences consécutives de même couleur, longueur ≥ 3), et **regrouper par rang** pour chercher les brelans/carrés (même rang, couleurs différentes, taille ≥ 3).
2. Les **jokers** sont des wildcards : les tester à chaque position manquante d'une suite/brelan candidate.
3. C'est un problème de **partition optimale** (chaque carte ne peut appartenir qu'à une seule combinaison à la fois) → modéliser comme un problème d'ensemble maximal de combinaisons disjointes :
   - Générer toutes les combinaisons valides possibles à partir de la main (suites de longueur 3 à 13, brelans/carrés de taille 3-4).
   - Résoudre par **backtracking avec mémoïsation** (l'espace est petit : max 15 cartes), en essayant récursivement d'inclure/exclure chaque combinaison candidate, pour maximiser le nombre total de cartes couvertes.
   - Pour 14-15 cartes le nombre de combinaisons candidates reste gérable (quelques dizaines) → backtracking simple suffisant, pas besoin de solveur externe.
4. Le résultat : liste de combinaisons retenues + liste des cartes isolées restantes.
5. **Suggestion de défausse** : parmi les cartes isolées, jeter celle qui a la plus faible probabilité de rejoindre une combinaison prochainement (peu d'exemplaires restants inconnus pour compléter une suite/brelan potentiel autour d'elle), en évitant de jeter une carte qui complèterait visiblement le jeu d'un adversaire proche de sortir (croisement avec la section 3).

### Pseudo-code simplifié
```ts
function findBestArrangement(hand: Card[]): { melds: Card[][], deadwood: Card[] } {
  const candidates = generateAllValidMelds(hand); // suites + brelans, jokers inclus
  let best = { melds: [], deadwood: hand };

  function backtrack(remainingCandidates: Card[][], usedCards: Set<string>, chosen: Card[][]) {
    const covered = chosen.flat().length;
    if (covered > best.melds.flat().length) {
      best = { melds: chosen, deadwood: hand.filter(c => !usedCards.has(c.id)) };
    }
    for (let i = 0; i < remainingCandidates.length; i++) {
      const meld = remainingCandidates[i];
      if (meld.some(c => usedCards.has(c.id))) continue; // conflit, carte déjà utilisée
      const newUsed = new Set(usedCards);
      meld.forEach(c => newUsed.add(c.id));
      backtrack(remainingCandidates.slice(i + 1), newUsed, [...chosen, meld]);
    }
  }

  backtrack(candidates, new Set(), []);
  return best;
}
```

## 5. Réinitialisation entre manches
Fonction `resetRound(playerCount, isDealer)` qui régénère un `GameState` propre en conservant uniquement les paramètres de config (nombre de joueurs), sans persister l'historique de la manche précédente (pas de stockage V1 — voir 00-cahier-des-charges.md pour la V2 avec historique).
