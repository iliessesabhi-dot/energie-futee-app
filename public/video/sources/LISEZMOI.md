# Vidéos de pose animées

Animations générées (lot F, décembre 2026), aux couleurs de la charte. Aucune image prise sur le net.
Sans texte ni son : valables dans les 7 langues. Seuls les numéros d'étape 1, 2, 3 de la fiche apparaissent.

- `../<id>.mp4` : vidéo lue par l'app (1080 × 1080, H.264, sans son, 15 à 16 s, en boucle).
- `poses.html` : source des 3 animations. Ouvrir dans un navigateur pour les voir (boutons en bas).
- `render.js` : exporte les images. `node render.js robinet` (Playwright), puis :

```bash
ffmpeg -framerate 30 -i frames-robinet/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 22 \
  -maxrate 900k -bufsize 1800k -preset slow -tune animation -an -movflags +faststart robinet.mp4
```

Quand EQWERGY fournit des vidéos réelles (voir `docs/videos-de-pose.md`), elles remplacent les `.mp4` **au même nom**.
