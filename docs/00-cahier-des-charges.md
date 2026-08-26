# Rami Assistant — Cahier des charges

## 1. Objectif
Webapp mobile-first qui assiste un joueur pendant une partie réelle de Rami tunisien (2 jeux, 108 cartes). L'app ne joue pas à sa place : elle enregistre ce qui se passe autour de la table (piochés/jetés) et en déduit :
- les cartes restantes inconnues (dans la pioche + mains adverses),
- des probabilités utiles (probabilité qu'une carte donnée soit encore disponible, probabilité qu'un rang/couleur sorte),
- la meilleure façon d'arranger sa propre main (suites/brelans + carte(s) à jeter),
- un suivi du nombre de cartes en main de chaque adversaire.

## 2. Utilisateur cible
Un seul utilisateur, sur téléphone, pendant qu'il joue en physique. Usage rapide entre deux tours : il doit pouvoir saisir une info en 1-2 taps.

## 3. Flux utilisateur
1. **Setup** : nombre de joueurs (2 à 6), l'utilisateur indique s'il est distributeur.
2. **Saisie de la main** : l'utilisateur sélectionne ses 14 (ou 15 si distributeur) cartes via un sélecteur visuel (grille rang × couleur).
3. **Écran de jeu** (boucle principale, répétée à chaque tour) :
   - L'app affiche la main organisée (suites/brelans détectés + isolées) et la carte suggérée à jeter.
   - L'utilisateur enregistre les actions des autres joueurs : qui pioche (pioche ou défausse), quelle carte est jetée.
   - Quand c'est le tour de l'utilisateur : il enregistre sa pioche, l'app réorganise sa main, il enregistre sa défausse.
   - Compteurs mis à jour en continu : cartes restantes dans la pioche, cartes en main par joueur, historique de la défausse visible.
4. **Panneau probabilités** : accessible à tout moment, montre la probabilité de piocher un rang/couleur donné, et quelles cartes sont "mortes" (toutes sorties).
5. **Fin de manche** : reset propre pour relancer une nouvelle donne sans recharger toute l'app.

## 4. Fonctionnalités MVP
- Sélecteur de cartes (main du joueur).
- Moteur d'arrangement optimal (voir 04-logique-metier-brain.md).
- Suivi pioche/défausse/mains adverses.
- Calcul de probabilités simples (cartes inconnues, probabilité par rang).
- Suggestion de défausse.
- Responsive téléphone (one-hand use), PWA installable.

## 5. Hors scope MVP (V2 potentielle)
- Multi-manches avec scoring cumulé.
- Historique/statistiques entre parties (nécessiterait un stockage persistant).
- Mode plusieurs utilisateurs sur le même appareil.
- Reconnaissance de cartes par caméra.

## 6. Fichiers du package
- `01-regles-rami-tunisien.md` — règles assumées, à valider.
- `02-stack-technique.md` — stack + versions exactes.
- `03-design-ui.md` — design system inspiré Apple, mobile-first.
- `04-logique-metier-brain.md` — algorithmes (arrangement, probabilités, suivi d'état).
