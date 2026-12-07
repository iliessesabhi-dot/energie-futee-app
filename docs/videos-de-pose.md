# Vidéos de pose : mode d'emploi

Pour l'équipe Énergie Futée. But : une vidéo muette de 10 à 20 secondes pour les 3 poses les plus difficiles.

| Équipement | id | Fichier |
| --- | --- | --- |
| Kit robinet | `robinet` | `public/video/robinet.mp4` |
| Joint de fenêtre | `joint` | `public/video/joint.mp4` |
| Bas de porte | `bas-de-porte` | `public/video/bas-de-porte.mp4` |

Dans l'app : bouton « Voir la vidéo » dans la fiche. Rien n'est chargé avant le clic.
La vidéo passe sans son, en boucle. Elle n'est pas gardée hors connexion. Sans vidéo, pas de bouton.

## 1. D'abord, demander à EQWERGY

- Demander s'ils ont déjà des vidéos de pose de ces 3 équipements.
- Demander une autorisation écrite (e-mail ou lettre) : réutiliser, recadrer et couper le son,
  dans l'app gratuite d'Énergie Futée. Garder cette autorisation.
- Leur vidéo a du texte incrusté ou une voix ? Demander une version sans texte, ou tourner nous-mêmes.
- Jamais de vidéo prise sur internet (YouTube, réseaux sociaux) : droits d'auteur.

## 2. Tourner nous-mêmes

Matériel : un téléphone, un trépied (ou une pile de livres), l'équipement, un vrai robinet, porte ou fenêtre.

- Filmer les mains seulement. Pas de visage.
  Un visage à l'image ? Autorisation écrite de droit à l'image, signée par la personne.
- Ni voix, ni nom, ni adresse, ni photo de famille à l'image.
- Fond neutre et rangé : mur clair, plan de travail vide.
- Bonne lumière : de jour près d'une fenêtre, ou plafonnier allumé. Pas de contre-jour.
- Téléphone fixe. Pas de zoom ni de mouvement pendant la prise.
- Gestes lents, bien au centre de l'image.
- Une vidéo par équipement. Elle suit les 3 étapes de la fiche, dans l'ordre
  (`content/equipements.json`, champ `steps`) :
  - robinet : dévisser le bout ; mettre le nouvel aérateur avec son joint ; revisser à la main, ouvrir l'eau ;
  - joint : trouver où l'air passe ; nettoyer et sécher le cadre fixe ; retirer le film, coller en appuyant ;
  - bas de porte : mesurer et couper ; nettoyer à l'alcool ménager ; retirer le film, coller, appuyer.
- Couper les temps morts (séchage, recherche d'un outil).
- Pas de texte incrusté : l'app est en 7 langues. Pas de musique.
- Filmer en carré si le téléphone le permet. Sinon, filmer large : on recadre ensuite.

## 3. Préparer le fichier

Format attendu :

- carré 1080 × 1080 (ou 4:5 : 1080 × 1350) ;
- MP4, codec H.264 ;
- sans piste son ;
- moins de 2 Mo.

Une commande `ffmpeg` (logiciel gratuit) recadre au centre, garde 20 secondes au plus, retire le son et compresse :

```bash
ffmpeg -i brut.mp4 -t 20 \
  -vf "crop='min(iw,ih)':'min(iw,ih)',scale=1080:1080,fps=30" \
  -c:v libx264 -pix_fmt yuv420p -crf 28 -maxrate 700k -bufsize 1400k -preset slow \
  -an -movflags +faststart robinet.mp4
```

- `-an` : retire le son. `-movflags +faststart` : la vidéo démarre avant la fin du chargement.
- `-t 20` : 20 secondes au plus. Ajouter `-ss 4` avant `-i` pour sauter les 4 premières secondes.
- `-maxrate 700k` : environ 1,75 Mo pour 20 secondes, au pire.
- Format 4:5 : remplacer le filtre par `"crop='min(iw,ih*4/5)':'min(ih,iw*5/4)',scale=1080:1350,fps=30"`.
- Le fichier du téléphone est un `.mov` (iPhone) : même commande, avec `-i brut.mov`.

Vérifier avant de livrer :

```bash
ls -l robinet.mp4    # moins de 2 000 000 octets (ou : taille dans l'explorateur de fichiers)
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height -of compact robinet.mp4
# une seule ligne attendue : codec_name=h264|codec_type=video|width=1080|height=1080 (pas d'« audio »)
```

Trop lourd ? Relancer avec `-maxrate 500k -bufsize 1000k`, ou `-t 15`. Puis regarder la vidéo sur un téléphone.

## 4. Mettre la vidéo dans l'app

C'est un contenu du lot F : une petite PR, par exemple `lot-f/videos-de-pose`.

1. Copier le fichier dans `public/video/`, avec l'id de l'équipement pour nom : `public/video/robinet.mp4`.
2. Dans `content/equipements.json`, ajouter le champ à l'équipement :

   ```json
   "video": "/video/robinet.mp4"
   ```

3. Lancer `npm run check`. Le test `src/lib/content.test.ts` vérifie le chemin (`/video/<id>.mp4`).
4. Ouvrir la fiche dans l'app, cliquer sur « Voir la vidéo » : elle tourne en boucle, sans son.

Ne pas ajouter `mp4` à la liste des fichiers gardés hors connexion (`globPatterns` de `vite.config.ts`).

## 5. Chronométrer les poses

Les durées de l'app sont des estimations (champ `minutes` de `content/equipements.json`) :

| Équipement | id | Durée dans l'app |
| --- | --- | --- |
| Thermomètre | `thermometre` | 1 min |
| Sablier | `sablier` | 2 min |
| Bloc de prises | `coupe-veille` | 5 min |
| Ampoule | `ampoule` | 5 min |
| Kit robinet | `robinet` | 5 min |
| Bas de porte | `bas-de-porte` | 10 min |
| Joint | `joint` | 20 min |

Protocole simple :

1. Trouver 3 personnes qui ne connaissent pas le kit.
2. Chacune pose les 7 équipements avec l'app. L'équipe n'aide pas (sauf danger).
3. Chrono par équipement : de l'ouverture de la fiche au clic sur « Posé chez moi ».
4. Noter les 3 temps, sans nom. Noter aussi ce qui a bloqué : utile pour la fiche et la FAQ.
5. Garder la médiane (le temps du milieu des 3), arrondie à la minute.
6. Corriger `minutes` dans `content/equipements.json` : nombre entier de 1 à 60 (règle du test).

Exemple : 7, 12 et 9 minutes pour le bas de porte. Médiane : 9. On écrit `"minutes": 9`.

Bas de porte et joint se posent à deux (`twoPeople`) : pour ces deux-là, chronométrer un binôme.
