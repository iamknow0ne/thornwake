# Thornwake

Jeu de réflexion roguelite en français. Traverse sept clairières pour rendre la lumière au cœur d’une forêt endormie. Chaque plateau de 7 × 7 est tiré au sort. Les trois reliques proposées après chaque étape changent d’une traversée à l’autre.

## Jouer

Ouvrir `index.html` dans un navigateur moderne, ou servir le dossier comme site statique. Tous les chemins sont relatifs. Aucune compilation ni dépendance réseau. Pour GitHub Pages, choisir la racine de la branche publiée.

- Glisser une plante ou toucher deux voisines pour les échanger. Au clavier, sélectionner la grille avec Tab, puis utiliser les flèches et Entrée ou Espace. Les échanges sans effet ne coûtent rien. Une suggestion apparaît après quelques secondes.
- Remplir toutes les jauges avant la fin des coups. « Récolte » compte toutes les espèces. Une ronce cède lors d’une récolte sur sa case ou sur une voisine horizontale ou verticale.
- Aligner quatre plantes pour créer un rayon, cinq pour un pouvoir de couleur, un L ou un T pour une explosion. Échanger une plante spéciale avec une voisine pour déclencher son pouvoir. Deux spéciales déclenchent les deux effets.
- Quand la jauge Éclosion est pleine, armer le sort puis choisir le centre de l’explosion. Le premier souffle ne recharge pas directement le sort. Les cascades suivantes le rechargent. Même à zéro coup, une Éclosion prête peut sauver la traversée.
- Choisir une relique après chaque clairière. Les effets se cumulent jusqu’à la fin de la traversée. Dépenser les graines au jardin pour améliorer les prochaines clairières. Une victoire débloque la difficulté Éclipse.

## Sauvegarde

État local uniquement, dans la clé `thornwake.v1` du navigateur. Les sauvegardes sont effectuées après résolution complète d’un coup, à l’entrée dans une clairière, lors du choix de relique et après un achat au jardin. Un navigateur peut restreindre le stockage, en particulier en navigation privée ou depuis un fichier local. Supprimer la clé efface également le jardin et les records.

## Conception

Les illustrations des plantes sont des tracés Canvas originaux dans `art.js`. Le décor est intégré dans `forest.webp`. Le moteur de jeu, les animations, la synthèse des effets sonores et la gestion du profil sont dans `game.js`. Le jeu tient compte de la préférence système de réduction des animations.

Pour tester les règles, vérifier la génération sans alignement initial, le retour arrière des échanges invalides, les réactions en chaîne des plantes spéciales, la fin de partie à zéro coup et la reprise avant et après le choix d’une relique.
