# Critique mousseur (comment ça marche)

## Tour 1
Scores : accroche 7, lisibilité 4, mouvement 7, variété 7, marque 8, son 7.
Pires problèmes : 1) caméra visée sur le bec alors que le mousseur est descendu : colonne d'eau géante, mousseur hors cadre ; 2) bulles d'air et filets invisibles (instances coupées par le frustum) ; 3) anneau de la grille vertical.
Corrections : caméra recadrée sur le mousseur (vue large puis gros plan sur les fenêtres), frustumCulled désactivé, anneau à plat, colonne d'eau plus fine.

## Tour 2
Scores : accroche 8, lisibilité 8, mouvement 8, variété 8, marque 8, son 8.
Bande 5-9 s : l'eau passe par le disque percé en filets, l'air entre par les fenêtres et se mélange, sort par la grille, puis le jet mousseux. Bulles un peu grosses en gros plan → réduites.

## Tour 3
Vérifié sur les images du rendu final. Tous les scores ≥ 8.
