# Stack technique — Rami Assistant

Versions vérifiées au 25 août 2026.

## 1. Choix général
Webapp front-end pure, sans backend (tout l'état vit dans le navigateur, session par session). Justification : usage solo, une seule "table" à la fois, pas besoin de synchronisation multi-appareils pour le MVP.

## 2. Dépendances principales

| Outil | Version recommandée | Notes |
|---|---|---|
| Node.js | 22 LTS | Node 18 est en fin de vie depuis avril 2025, éviter. |
| React | 19.2.x | Dernière stable. |
| Vite | 8.x | Build tool, HMR rapide, bon support mobile en dev via `--host`. |
| TypeScript | 5.9.x | TypeScript 7.0 (compilateur natif Go) vient de sortir mais l'écosystème de plugins/outils n'a pas encore totalement rattrapé — rester sur la branche 5.x pour un projet solo évite les frictions. Migration vers 7.x possible plus tard. |
| Tailwind CSS | 4.3.x | Nouvelle architecture CSS-first (plus de `tailwind.config.js` obligatoire, config via `@theme` dans le CSS). |
| Zustand | 5.x | State management léger, plus simple qu'un Context/Reducer pour cet usage (état de partie global : joueurs, pioche, défausse, main). |
| vite-plugin-pwa | dernière version compatible Vite 8 | Pour rendre l'app installable sur téléphone (icône sur l'écran d'accueil, plein écran). |

## 3. Structure de dossiers proposée
```
rami-assistant/
├── src/
│   ├── components/       # UI (CardPicker, Hand, DiscardPile, PlayerTracker...)
│   ├── engine/           # logique pure (voir 04-logique-metier-brain.md), testable sans React
│   │   ├── deck.ts
│   │   ├── melds.ts      # détection/optimisation des combinaisons
│   │   ├── probability.ts
│   │   └── gameState.ts
│   ├── store/            # store Zustand
│   ├── styles/           # design tokens (voir 03-design-ui.md)
│   ├── App.tsx
│   └── main.tsx
├── public/
│   └── manifest.json     # PWA
├── index.html
├── vite.config.ts
├── tailwind.config.ts    # ou @theme dans index.css selon approche Tailwind 4
└── package.json
```

## 4. Pourquoi pas de backend
- Pas de compte utilisateur, pas de multi-appareil requis pour le MVP.
- `engine/` doit être écrit en pur TypeScript, sans dépendance React, pour rester facilement testable et réutilisable si un backend est ajouté plus tard (V2 : historique de parties).

## 5. Responsive / mobile
- Développement mobile-first : breakpoints Tailwind par défaut, mais design pensé pour ~375–430px de large en priorité (voir 03-design-ui.md).
- PWA : `manifest.json` + service worker basique (cache statique) pour installation sur écran d'accueil iOS/Android.
- Tester avec Chrome DevTools device toolbar + `vite --host` sur le téléphone réel via le réseau local.
