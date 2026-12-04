# tests/ — lot G

Tests de bout en bout Playwright : parcours (QR → kit → fiche, dépannage, questionnaire, back-office),
accessibilité (axe), hors connexion, téléphone lent, arabe de droite à gauche.
Les tests unitaires restent à côté du code (`*.test.ts`, lancés par `npm test` à la racine).

Ce dossier a son propre `package.json` : Playwright ne s'installe pas avec l'app.

## Lancer

```bash
cd tests
npm ci
npx playwright install --with-deps chromium   # une fois
npm run e2e                                   # construit l'app, la sert sur :4173, lance les tests
npm run e2e:report                            # rapport HTML (captures et traces des échecs)
npm run typecheck
```

Les tests tournent sur la version construite (`vite build` + `vite preview`), seule à avoir le service worker.
Téléphone simulé : Pixel 7 (Chromium).

## Contenu

| Fichier | Vérifie |
| --- | --- |
| `socle.spec.ts` | accueil en français sans erreur, manifeste PWA, chaque URL répond |
| `partenaire.spec.ts` | QR `/b/<code>` et `/q/<code>` : partenaire retenu, code invalide refusé |
| `langues.spec.ts` | 7 langues : choix, `lang`/`dir`, mémorisé ; arabe RTL, police, pas de débordement |
| `rtl-classes.spec.ts` | aucune classe `ml-`, `mr-`, `left-`, `text-left`… dans `src/` (propriétés logiques) |
| `accessibilite.spec.ts` | axe WCAG 2.1 AA en français et en arabe, boutons ≥ 48 px, texte ≥ 16 px |
| `hors-connexion.spec.ts` | après une visite, l'app, le logo et les polices marchent sans réseau |
| `telephone-lent.spec.ts` | accueil < 8 s en 3G sur processeur ×4, JS < 250 Ko compressé, back-office non chargé |
| `parcours.spec.ts` | parcours complets par lot, en `test.fixme` jusqu'à la fusion du lot |

## Quand un lot est fusionné

Remplacez son `test.fixme` dans `parcours.spec.ts` par le vrai parcours. Quand le lot F livre une langue,
retirez-la de `EN_ATTENTE_DE_TRADUCTION` dans `langues.spec.ts`.
