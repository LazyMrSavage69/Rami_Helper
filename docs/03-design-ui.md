# Design UI — Rami Assistant

Direction : reprendre les codes visuels rendus publics par Apple (Human Interface Guidelines, police système SF) pour une interface propre, sobre, "iOS-like". Pas de skeuomorphisme de cartes à jouer réalistes : on reste dans une esthétique plate, épurée, orientée données/actions rapides.

## 1. Typographie
- Police : `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, sans-serif` (fallback système = rendu natif Apple sur iPhone sans charger de police).
- Titres d'écran : 22–28px, semi-bold.
- Corps/labels : 15–17px, regular. Respecter les tailles minimales lisibles sur petit écran (jamais en dessous de 13px).
- Chiffres (compteurs, probabilités) : variante tabulaire si possible pour un alignement propre.

## 2. Couleurs (mode clair par défaut, dark mode en option)
| Rôle | Couleur | Usage |
|---|---|---|
| Fond principal | `#F2F2F7` (iOS systemGroupedBackground) | Fond des écrans |
| Surface / cartes UI | `#FFFFFF` | Cards, listes, sheets |
| Accent principal | `#007AFF` (iOS blue) | Boutons primaires, sélection active |
| Succès | `#34C759` | Combinaison valide, carte "sûre" |
| Alerte / à jeter | `#FF3B30` | Carte suggérée à jeter, alerte |
| Texte principal | `#1C1C1E` | Texte fort |
| Texte secondaire | `#8E8E93` | Labels, compteurs, sous-titres |
| Séparateurs | `#E5E5EA` | Lignes de séparation façon Réglages iOS |

## 3. Composants clés
- **Cartes** : rectangles arrondis (rayon ~8px), rang en haut à gauche, couleur (symbole) au centre, fond blanc, ombre légère. Couleur du texte : noir pour Pique/Trèfle, rouge iOS (`#FF3B30`) pour Cœur/Carreau.
- **Sélecteur de main** : grille 4 couleurs × 13 rangs, tap pour ajouter/retirer une carte, compteur "12/14" toujours visible en haut.
- **Listes** : style "Réglages iOS" — fond blanc, séparateurs fins, rangée avec label à gauche / valeur à droite, tap targets ≥ 44×44px (norme Apple HIG).
- **Boutons** : pleins (fond `#007AFF`, texte blanc, radius ~12px) pour l'action principale de l'écran ; texte seul en accent bleu pour actions secondaires. Pas de boutons "flat gris" sans distinction claire primaire/secondaire.
- **Bottom sheet / modales** : pour saisir rapidement "qui a joué quoi" sans changer d'écran (pattern iOS : sheet qui remonte du bas, coins arrondis en haut).
- **Navigation** : tab bar en bas (Main / Table / Probabilités), icônes simples (style SF Symbols — utiliser un set d'icônes outline cohérent type Lucide en fallback web).

## 4. Layout mobile
- Mobile-first, largeur cible 375–430px, un seul enfant scrollable par écran.
- Respecter les safe areas (`env(safe-area-inset-bottom)` etc.) pour les iPhone à encoche/Dynamic Island.
- Actions fréquentes (enregistrer une pioche/défausse adverse) accessibles en un tap depuis l'écran principal, pas enfouies dans un menu.
- Feedback immédiat (changement de couleur/état) à chaque tap, pas de temps de chargement perceptible — tout est calculé côté client instantanément.

## 5. Dark mode (optionnel, V1.1)
- Fond `#000000` / surfaces `#1C1C1E`, mêmes accents (`#0A84FF` en dark, variante iOS du bleu).
- Prévoir les tokens couleur comme variables CSS dès le départ pour basculer facilement.
