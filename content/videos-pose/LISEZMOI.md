# Vidéos de pose animées

Source des vidéos `public/video/<id>.mp4` (lot F, décembre 2026). Illustrations générées aux couleurs de la charte,
gestes en gros plan, aucune image prise sur le net. Sans texte ni son : valables dans les 7 langues.
Seuls les numéros d'étape 1, 2, 3 de la fiche apparaissent. Ouverture et fin sur le logo.

Gardée hors de `public/` pour ne pas entrer dans le cache hors connexion.

- `poses.html` : les 3 animations. Ouvrir dans un navigateur pour les voir (boutons en bas).
- `render.js` : `node render.js robinet` rend `robinet.mp4` en 1080 × 1080, 30 i/s, H.264, sans son (Playwright + ffmpeg).
- `assets/` : logo et police Fira Sans (licence OFL).

Quand EQWERGY fournit des vidéos réelles (voir `docs/videos-de-pose.md`), elles remplacent les `.mp4` **au même nom**.
