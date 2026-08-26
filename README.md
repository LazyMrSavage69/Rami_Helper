# Rami Assistant 🃏

Webapp mobile-first qui assiste un joueur pendant une partie **réelle** de Rami tunisien (2 jeux de 52 + 4 jokers = 108 cartes). L'app ne joue pas à ta place : tu saisis ce qui se passe autour de la table et elle en déduit, en temps réel :

- ♠️ **Arrangement optimal de ta main** — suites, brelans, jokers wildcard (backtracking mémoïsé)
- 🗑️ **Suggestion de défausse** — quelle carte jeter pour perdre le moins de potentiel
- 📊 **Probabilités** — chance qu'une carte soit encore disponible, cartes « mortes », alerte « adversaire proche de sortir »
- 👀 **Suivi des adversaires** — nombre de cartes en main de chacun, historique de la défausse

Installable comme PWA sur l'écran d'accueil du téléphone. 100 % frontend : aucune donnée ne quitte le navigateur.

## Fonctionnement

1. **Setup** : 2 à 6 joueurs, indique si tu distribues.
2. **Saisie de main** : sélectionne tes 14 (ou 15) cartes dans une grille visuelle rang × couleur.
3. **Boucle de jeu** : à chaque tour, enregistre les pioches/défausses des autres ; l'app maintient les compteurs, réorganise ta main et te suggère la carte à jeter.
4. **Panneau probabilités** : consultable à tout moment entre deux tours.
5. **Fin de manche** : reset propre sans quitter l'app.

## Démarrage

Prérequis : **Node.js ≥ 22.12** (développé avec Node 22 LTS).

```bash
npm install
npm run dev        # serveur Vite exposé sur le réseau local (--host)
```

Ouvre l'URL affichée par Vite (section `Network`) sur ton téléphone, même Wi-Fi.

Autres commandes :

```bash
npm run test        # tests Vitest (moteur de jeu)
npm run build       # typecheck + build production + service worker
npm run preview     # sert le build (utile pour tester la PWA)
npm run gen:icons   # régénère les icônes PWA (public/icons/)
```

### Installer la PWA

- **iPhone** : Safari → Partager → « Sur l'écran d'accueil » (fonctionne même en HTTP local).
- **Android** : Chrome n'autorise l'installation que sur HTTPS — active temporairement `chrome://flags/#unsafely-treat-insecure-origin-as-secure` avec l'URL réseau, ou sers le build derrière un tunnel HTTPS (`npx localtunnel --port 4173` après `npm run build && npm run preview`).

## Stack technique

| Outil | Rôle |
|---|---|
| [React 19](https://react.dev) | UI |
| [Vite 8](https://vite.dev) | Build & dev server |
| [TypeScript 5.9](https://www.typescriptlang.org) | Typage strict |
| [Tailwind CSS 4](https://tailwindcss.com) | Styles (config CSS-first via `@theme`) |
| [Zustand 5](https://zustand.docs.pmnd.rs) | État global |
| [Vitest 4](https://vitest.dev) | Tests unitaires du moteur |
| [vite-plugin-pwa](https://vite-pwa-org.netlify.app) | PWA installable |

## Structure

```
src/
├── engine/        # logique pure TS, testable sans React
│   ├── deck.ts          # 108 cartes (2×52 + 4 jokers), types Card/Suit/Rank
│   ├── melds.ts         # suites/brelans, jokers wildcard, backtracking mémoïsé
│   ├── probability.ts   # cartes mortes, probabilités, alerte "proche de sortir"
│   └── gameState.ts     # état complet, événements, sanity check, resetRound
├── store/         # store Zustand (phases, overlays, toasts, actions)
├── components/    # UI mobile-first (design system inspiré iOS)
└── styles/        # tokens Tailwind 4 via @theme (pas de tailwind.config.js)
docs/              # cahier des charges, règles, stack, design system, algorithmes
```

Les documents `docs/00`–`docs/04` constituent le dossier de spécification complet : règles assumées du Rami tunisien, choix techniques, design system et algorithmes du moteur.

## Décisions de conception

Quelques points de règles ambigus ou non spécifiés ont été tranchés (détails dans [`docs/04-logique-metier-brain.md`](docs/04-logique-metier-brain.md)) :

- Pas de minimum de points pour poser : on peut sortir dès que la main (moins la défausse) forme des combinaisons valides.
- Tout se joue caché jusqu'à la sortie finale : pas d'étalage progressif sur la table.
- Brelan/carré avec couleurs strictement distinctes ; l'As vaut bas (A-2-3) ou haut (Q-K-A), jamais les deux dans la même suite.
- Le moteur d'arrangement supporte jusqu'à 26 cartes (bitmask 32 bits).

## Limites connues

- Aucune persistance : fermer l'onglet perd la partie (choix assumé pour le MVP).
- Une seule manche à la fois ; pas d'undo — en cas d'erreur, utiliser « Nouvelle manche ».
- Probabilités = approximation uniforme sur le pool inconnu (pas de lecture de jeu avancée).
- Scoring de fin de manche hors scope MVP.

## Licence

[MIT](LICENSE)
