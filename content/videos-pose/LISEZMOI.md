# Vidéos de pose animées

Source des vidéos `public/video/<id>.mp4`. Gardée hors de `public/` pour ne pas entrer dans le cache hors connexion.
Sans texte ni son : valables dans les 7 langues. Seuls les numéros d'étape 1, 2, 3 de la fiche apparaissent.
Aucune image prise sur le net.

## Version en ligne : 3D (décembre 2026)

`3d/<id>/` : films three.js (les 7 équipements ; `lib/ui.js` = pastille, coche, fin logo communes) (dont `3d/mousseur/` → `mousseur-explication.mp4`, vidéo « comment ça marche » de la fiche robinet) faits avec le plugin Motion Reel (style pub produit, pièces qui bougent seules, sans main).
Chaque film est une fonction pure du temps (`window.seek(t)`). 16 s, 1080 × 1080.

- `film.js` : le film ; `lib/` : moteur (springs, three.js) ; `docs/critique.md` : tours de critique.
- Rendu : script `render.mjs` du plugin Motion Reel (`--film <id> --format 1x1 --video-only --fps 30`),
  puis encodage app : `ffmpeg -i video_1x1.mp4 -c:v libx264 -pix_fmt yuv420p -crf 23 -maxrate 1100k -bufsize 2200k -preset slow -an -movflags +faststart <id>.mp4` (< 2 Mo).
- `three` et `opentype.js` viennent de npm (`npm i three opentype.js` dans le dossier de travail).

## Ancienne version 2D

`poses.html`, `render.js`, `assets/` : version 2D précédente (`node render.js robinet`).

Quand EQWERGY fournit des vidéos réelles (voir `docs/videos-de-pose.md`), elles remplacent les `.mp4` **au même nom**.
