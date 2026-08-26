# Règles du Rami tunisien (assumées) — À VALIDER

⚠️ Ce fichier documente les règles standards que je connais du Rami tunisien. Vérifie chaque point : si une règle diffère dans tes parties, corrige ce fichier avant de lancer le développement, car toute la logique de suggestion (`04-logique-metier-brain.md`) en dépend.

## 1. Matériel
- **2 jeux de 52 cartes + jokers** = 108 cartes au total (confirmé par toi).
- Rangs : As, 2 à 10, Valet, Dame, Roi (l'As peut être haut ou bas selon la suite formée).
- 4 couleurs : Cœur, Carreau, Trèfle, Pique.
- Jokers : cartes joker classiques, utilisables comme n'importe quelle carte dans une combinaison.

## 2. Joueurs et distribution
- 2 à 6 joueurs.
- Le distributeur reçoit **15 cartes**, chaque autre joueur reçoit **14 cartes**.
- Le reste des cartes forme la **pioche** (face cachée), la première carte retournée lance la **défausse** (face visible).

## 3. Déroulement d'un tour
Chaque joueur, à son tour :
1. **Pioche** une carte : soit du sommet de la pioche (cachée), soit du sommet de la défausse (visible, connue de tous).
2. Réorganise sa main.
3. **Jette** une carte face visible sur la défausse.

## 4. Combinaisons valides
- **Suite** ("suite"/"séquence") : 3 cartes ou plus, même couleur, rangs consécutifs (ex. 5-6-7 de Cœur).
- **Brelan/Carré** : 3 ou 4 cartes de même rang, couleurs différentes (ex. 7 de Cœur, 7 de Pique, 7 de Trèfle).
- Un **joker** remplace n'importe quelle carte manquante dans une combinaison. Un joueur peut récupérer un joker posé sur la table en le remplaçant immédiatement par la carte exacte qu'il représente.

## 5. Sortie / fin de manche
- Pour "sortir", un joueur doit pouvoir arranger toute sa main (moins la carte finale jetée) en combinaisons valides.
- Le premier joueur à sortir remporte la manche ; les autres comptent leurs cartes restantes comme pénalité (valeur assumée : cartes numérotées = valeur faciale, figures = 10, As = 1 ou 15 selon variante, joker = valeur forte).

## 6. Points à confirmer avec toi
- [ ] Faut-il un minimum de points pour la première combinaison posée (comme au Rami 500), ou peut-on sortir directement dès que la main est complète ?
- [ ] Un joueur peut-il étaler ses combinaisons progressivement sur la table (visible pour tous) avant de sortir, ou tout se joue-t-il caché jusqu'à la sortie finale ?
- [ ] Valeur exacte des cartes en cas de pénalité (utile seulement si on ajoute un scoring plus tard).
- [ ] Nombre de jokers exact dans les 108 cartes (2 par jeu = 4 au total, à confirmer).
