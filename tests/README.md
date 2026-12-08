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
| `langues.spec.ts` | 4 langues : choix, `lang`/`dir`, mémorisé ; arabe RTL, police, pas de débordement |
| `rtl-classes.spec.ts` | aucune classe `ml-`, `mr-`, `left-`, `text-left`… dans `src/` (propriétés logiques) |
| `accessibilite.spec.ts` | axe WCAG 2.1 AA en français et en arabe, boutons ≥ 48 px, texte ≥ 16 px |
| `hors-connexion.spec.ts` | après une visite, l'app, les photos des fiches et les polices marchent sans réseau |
| `telephone-lent.spec.ts` | accueil < 8 s en 3G sur processeur ×4, JS < 250 Ko compressé, back-office non chargé |
| `propositions.spec.ts` | chauffage, Bravo, rappel agenda, langue du téléphone, compteurs, contact du partenaire, « Écouter », « Qui sommes-nous ? » |
| `parcours.spec.ts` | parcours kit, dépannage, écogestes, questionnaire, back-office sans connexion |

## Base simulée

`e2e/fixtures.ts` intercepte tout appel à `*.supabase.co` : **aucun test n'écrit dans la base de production**.
Les tests importent `test` et `expect` depuis `./fixtures`. La fixture `base` enregistre les appels
(`base.appelsDe('submit_response')`) et permet de changer une réponse (`base.reponse('get_published_questionnaire', …)`).

## Quand un lot est fusionné

Le back-office connecté est testé sans e-mail Supabase : `e2e/connecte.ts` pose une session déjà ouverte
(la connexion est un mot de passe) et la fixture `base` répond aux tables (`base.table('questions', …)`) ;
les écritures de l'app sont lues dans `base.ecritures`. Plus aucun `test.fixme` dans `parcours.spec.ts`.
