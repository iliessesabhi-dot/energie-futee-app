# AGENTS.md — règles communes Énergie Futée

À lire par chaque agent (et chaque humain) avant de coder. L'app est développée en décembre 2026
par plusieurs agents en parallèle : ces règles évitent qu'ils se marchent dessus.

## Le produit en 5 lignes

- PWA mobile pour les bénéficiaires d'un kit d'économie d'énergie (pilote : 50 kits, CCAS de Mulhouse).
- Bénéficiaire **sans compte** : accueil (langue, logement), mon kit (7 équipements), fiches de pose,
  dépannage par boutons, écogestes et aides, questionnaire anonyme à 3 mois.
- Back-office : association (tout, export Excel, éditeur de questionnaire, partenaires, QR codes) et
  partenaire, ex. CCAS (lecture seule des chiffres agrégés de sa structure, à partir de 5 réponses, bilan PDF).
  Un super-admin (responsable technique) gère les admins association.
- 4 langues : `fr` (défaut), `en`, `ar` (droite à gauche), `tr` (cahier des charges V3, 8 déc. 2026 ; albanais, allemand et roumain retirés). La base accepte encore `sq`, `de`, `ro` pour les anciennes réponses.
- Gratuit : Vercel Hobby + Supabase Free. Pas de Google Sheets, pas de chatbot IA, pas de traceur.

Références : cahier des charges V2 et maquette 1 (fichiers du projet), plan de travail (Claude Doc).

## Commandes

```bash
npm install
cp .env.example .env.local      # puis remplir avec `npx supabase status`
npm run db:start                # base locale (Docker requis), applique migrations + seed
npm run dev                     # http://localhost:5173
npm run check                   # types + lint + tests : doit passer avant toute PR
npm run test:db                 # migrations + tests RLS sur un Postgres nu (DATABASE_URL)
npm run db:types                # régénère src/types/db.ts après une migration (lot 0)
```

## Propriété des dossiers

Un lot = un dossier = une branche = des petites PR. **Ne modifiez pas les dossiers des autres lots.**

| Lot | Contenu | Dossier(s) à vous | Branche |
| --- | --- | --- | --- |
| 0. Contrats | schéma, types, i18n, tokens, composants de base, routes, formats | `supabase/`, `src/types/`, `src/ui/`, `src/lib/`, `src/routes.ts`, `src/App.tsx`, `locales/*/common.json`, configs | `lot-0/*` |
| A. Parcours kit | accueil, mon kit, 7 fiches, jauge, économies, progression locale | `src/features/kit/` | `lot-a/*` |
| B. Dépannage, écogestes | arbre FAQ, étiquette énergie, aides, compteur FAQ | `src/features/aide/` | `lot-b/*` |
| C. Questionnaire public | une question par écran, envoi anonyme, une réponse par téléphone | `src/features/questionnaire/` | `lot-c/*` |
| D. Tableau de bord | connexion par mot de passe, rôles, indicateurs, filtres, export Excel, bilan PDF | `src/features/admin/tableau/` | `lot-d/*` |
| E. Éditeur, partenaires | questions (modifier, ajouter, désactiver, réordonner), aperçu, publication, partenaires, QR, écran « Créer un compte » | `src/features/admin/editeur/` | `lot-e/*` |
| F. Contenus | textes des fiches, FAQ, écogestes, chiffres fictifs, traductions, images, page « Qui sommes-nous » | `content/`, `locales/` (sauf `common.json`), `public/img/`, `public/video/`, `src/features/apropos/` | `lot-f/*` |
| G. Qualité | Playwright, accessibilité, hors connexion, téléphone lent | `tests/` | `lot-g/*` |

Code partagé à l'intérieur d'un lot : sous-dossiers libres dans votre dossier (`components/`, `hooks/`…).
Besoin de quelque chose dans un dossier du lot 0 (nouveau champ en base, type, composant commun,
clé de stockage, route) : **ouvrez une issue « Demande lot 0 »** ou demandez dans le fil du projet.
Ne contournez pas en dupliquant un type ou un composant.

Chaque lot exporte un composant par défaut depuis `src/features/<lot>/index.tsx`, monté par `src/App.tsx`
sur ses URL (voir `src/routes.ts`). Il gère ses sous-routes avec `<Routes>` de `react-router`.

## Contrats du lot 0 (figés)

### Base de données — `supabase/migrations/`

| Table | Contenu | Écrit par | Lu par |
| --- | --- | --- | --- |
| `partners` | structure, `code` du QR (`mulhouse`), contact pour les familles (`contact_phone`, `contact_hours` multilingue, `contact_place`) | association | association, CCAS (la sienne) ; public : nom et contact par `get_partner_public` |
| `questionnaires` | titre, partenaire (null = tous), statut `draft/published/closed`, dates | association | public si publié |
| `questions` | type, `label` en JSON multilingue, `options`, ordre, obligatoire, actif | association | public si actif et publié |
| `responses` | questionnaire, partenaire, langue, logement, chauffage (`heating`), **jour** d'envoi | RPC `submit_response` | association |
| `answers` | valeur d'une réponse | RPC `submit_response` | association |
| `faq_views` | nœud FAQ vu, langue, partenaire, jour | RPC `log_faq_view` | association |
| `app_events` | compteur de parcours : événement (`AppEvent`), équipement, langue, partenaire, jour | RPC `log_app_event` | association |
| `staff` | compte back-office, rôle `association` / `partner`, partenaire, `is_superadmin` | base (à la 1re connexion) ; admin | chacun sa ligne ; association |
| `staff_invites` | comptes créés depuis l'écran « Créer un compte » (e-mail, rôle, partenaire) | admin association | association |

RPC (appel : `supabase.rpc('nom', {...})`) :

- `get_partner_name(p_code)` → nom de la structure ou null (public, pour « Kit remis par »)
- `get_partner_public(p_code)` → `PartnerPublic | null` : nom et contact d'aide de la structure (public).
  Côté app : `usePartnerPublic()` de `src/lib/partner.ts` (gardé sur le téléphone pour le hors connexion) et le
  composant `PartnerContact`. Afficher seulement si `hasContact(partner)`.
- `get_published_questionnaire(p_partner_code)` → `PublicQuestionnaire | null` (public)
- `submit_response(p_questionnaire_id, p_partner_code, p_lang, p_housing, p_answers, p_heating?)` → id (public).
  `p_heating` : `HeatingType` choisi à l'accueil, ou null ; une valeur inconnue est ignorée.
  Erreurs : voir `SubmitError` dans `src/types/domain.ts`.
- `log_faq_view(p_node_id, p_lang, p_partner_code)` (public)
- `log_app_event(p_event, p_equipment, p_lang, p_partner_code)` (public) : côté app, toujours par `trackEvent()` de
  `src/lib/track.ts` (langue et partenaire ajoutés tout seuls, rien hors connexion, option `once`).
  Équipement obligatoire pour `fiche_open`, `installed`, `uninstalled`, interdit pour les autres.
- `partner_stats(p_partner_id, p_from, p_to)` → `PartnerStats` (back-office ; partenaire : sa structure seulement,
  `below_threshold` sous 5 réponses ; jamais de texte libre ; `by_heating` depuis la migration 0400)
- `keepalive_ping()` : anti-pause, appelé par le cron.

Comptes du back-office : **aucun e-mail**. L'écran « Créer un compte » (lot E) appelle la fonction Supabase
`staff-accounts` (`supabase/functions/`, clé service_role côté serveur), qui crée le compte avec un
**mot de passe provisoire** (e-mail confirmé d'office) et l'invitation `staff_invites` (profil **admin association**
ou **partenaire** + structure) ; le trigger crée la ligne `staff`. L'admin transmet lui-même l'identifiant et le mot de
passe. Le compte porte `app_metadata.must_change_password`: tant qu'il est là, l'app affiche l'écran « Choisissez
votre mot de passe » (`src/features/admin/auth/`) et la base refuse tout accès back-office (`is_association`,
`my_partner_id`, `is_superadmin`). Le drapeau tombe quand la personne change son mot de passe. « Mot de passe oublié »
= l'admin génère un nouveau provisoire. Connexion : `signInWithPassword`. Un compte sans ligne `staff` n'a accès à
rien. Un admin association crée des comptes partenaires ; seul le **super-admin** crée ou modifie des admins association.

Règles de l'éditeur imposées par la base : une question qui a des réponses ne change ni de type ni de
questionnaire, on ne retire pas une option déjà choisie, on ne la supprime pas (on la désactive, ou on crée
une nouvelle question avec `replaces_question_id`). Le français est obligatoire dans tout texte multilingue.
Textes libres : 280 caractères maximum.

« Précisez » (cahier des charges V3) : une question `text` facultative placée juste après une question à choix
qui a l'option de valeur `autre` s'affiche sur le même écran, seulement si « autre » est coché (`toScreens`,
`src/features/questionnaire/logic.ts`). Rien en base : dans l'éditeur, ce sont deux questions qui se suivent.

**Jamais** de donnée personnelle de bénéficiaire : ni nom, ni téléphone, ni e-mail, ni IP, ni heure précise.
**Jamais** la clé `service_role` dans le navigateur ou dans une variable `VITE_`.

### Types — `src/types/`

- `domain.ts` : types métier (équipement, fiche, FAQ, question, réponse, partenaire, stats). Utilisez-les.
- `db.ts` : types de la base pour le client Supabase typé (`src/lib/supabase.ts`).

### Langues — `locales/<langue>/<écran>.json`

- Espaces de noms : `common`, `accueil`, `kit`, `aide`, `ecogestes`, `questionnaire`, `apropos`.
- Première visite : l'app s'ouvre dans la langue du téléphone si elle la connaît (`detectLang`), sinon en français.
  Le choix de la personne (sélecteur de l'accueil) est gardé et passe devant.
  `useTranslation('kit')` puis `t('sheet.markInstalled')`, ou `t('common:actions.next')`.
- Le français est la référence : toute clé existe d'abord dans `locales/fr/`. Les autres langues peuvent
  manquer une clé (repli automatique sur le français) mais ne doivent pas en inventer.
- Variables : `{{count}}`, identiques dans toutes les langues (vérifié par les tests).
- Un lot qui a besoin d'une nouvelle clé l'ajoute **en français** dans le fichier de son écran ; le lot F traduit.
- Textes des contenus et des questions : objet `I18nText` (`{ fr, en?, ar?, … }`), affiché avec `tr(texte)`
  de `src/lib/i18n.ts`.
- Back-office (`/admin`) : en français seulement, textes directement dans le code.
- Arabe : `dir="rtl"` posé automatiquement sur `<html>`. Utilisez les propriétés logiques
  (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`) et jamais `ml-`/`mr-`/`left-`/`right-`.
  Icônes directionnelles : `rtl:-scale-x-100`. Nombres dans un texte arabe : `<bdi dir="ltr">`.

### Design — `src/ui/`

- Tokens dans `src/ui/theme.css` (Tailwind 4, `@theme`) : `bg-bleu`, `text-orange-fonce`, `bg-creme`,
  `text-gris`, `bg-alerte-fond`, `rounded-md`, `min-h-touch`, etc. **Pas de couleur en dur** (`#…`) ailleurs.
- Couleurs de la charte (26/11/2026). Contrastes : texte blanc sur `orange-fonce` (5,1:1) pour les boutons ;
  **pas** de texte blanc normal sur `orange` (3,5:1), réservé aux pastilles, gros chiffres, décor.
- Police Fira Sans (charte), Noto Sans Arabic pour l'arabe, auto-hébergées. Texte courant 17 px, jamais
  sous 16 px sauf mentions.
- Cibles tactiles 48 px minimum (`min-h-touch`). Une idée par écran, phrases de 10 mots maximum (charte).
- Composants de base : `Button`, `Card` (pastille numérotée, un seul niveau : pas de Card dans une Card),
  `Header` (en-tête clair, titre bleu sur 2 lignes ; sans `title` = en-tête d'accueil avec liseré bleu et
  logo ; `end` s'affiche en gris, ne pas lui donner de couleur), `Gauge`, `Notice` (alerte sécurité en
  rouge), `LanguagePicker` (4 langues : nom + code gris, sans drapeau), `Screen` (colonne 480 px max, 960 px à partir de md avec `wide` ; fond
  crème autour sur ordinateur), `TabBar` (onglets du bas Mon kit / Dépannage / Écogestes, à passer en
  `footer` de `Screen`), `EquipmentIcon` (pictogrammes des 7 équipements, aussi dans le questionnaire),
  `PartnerContact` (nom, bouton d'appel, horaires, lieu ; données de `usePartnerPublic()`), `Gauge` avec `start`
  (« Kit reçu » : la barre part d'un premier pas rempli). Pas de bandeau bleu plein en haut des écrans : la règle « bandeau bleu » de la
  charte vaut pour l'imprimé (revue design du 4 déc.).
- Mise en page de référence : maquette 1 (`maquettes/maquettes-energie-futee.html` du projet).

### Contenus — `content/`

Formats typés dans `src/types/domain.ts`, chargés par `src/lib/content.ts`, vérifiés par
`src/lib/content.test.ts` (un contenu invalide fait échouer la CI).

- `equipements.json` : les 7 fiches (`Equipment`), exactement 3 étapes chacune. `order` = ordre d'affichage, du plus
  facile au plus long (thermomètre, sablier, bloc de prises, ampoule, robinet, bas de porte, joint) ; `minutes`
  (estimation à chronométrer), `tools` (absent = sans outil), `twoPeople`, `heating` (lié au chauffage : hors de
  l'économie en euros en chauffage collectif, `gainCollective` remplace `gain`), `extra` (deuxième consigne sous les
  étapes ; `contact` = montrer le contact du partenaire), `video` (`/video/<id>.mp4`, chargée à la demande).
  `EQUIPMENT_IDS` garde l'ordre du devis et sert de clé partout.
- `faq.json` : arbre de boutons (`FaqContent`) ; `entries` = points d'entrée, `nodes` = questions/réponses.
  Exemple complet : `robinet.fuite`. **Ne jamais renommer un id publié** (il sert au compteur `faq_views`).
  Clic « Mon problème n'est pas réglé » : compté dans `faq_views` sous l'id `<entrée>.non-regle`
  (ex. `robinet.non-regle`), qui n'existe pas dans `faq.json` (convention lot B, à lire par le lot D).
- `ecogestes.json` : étiquette énergie, 3 postes énergivores, aides, écogestes (`EcoContent`). Chaque geste peut
  porter `season` (`winter` octobre-avril, `summer` mai-septembre), `equipment` (proposé une fois posé) et
  `heatingControl` (écarté en chauffage collectif) : ils servent au « geste de la semaine ».
- `apropos.json` : photos réelles de la page « Qui sommes-nous » (kit, ESAT, remise), vide tant qu'il n'y en a pas.
- `economies.json` : euros par équipement et par logement. **Chiffres fictifs** (`fictitious: true`) :
  l'app affiche « Exemple » tant que c'est vrai.
- Images : `public/img/<id-equipement>.webp` (images générées ; remplacées en janvier par les photos
  EQWERGY au même nom, sans toucher au code). Jamais de photo prise sur le net.
- Vidéos de pose : `public/video/<id>.mp4` (10 à 20 s, sans paroles, moins de 2 Mo), hors du cache hors connexion.
  Mode d'emploi du tournage : `docs/videos-de-pose.md`.

### Stockage sur le téléphone — `src/lib/storage.ts`

Clés : `lang`, `housing`, `heating` (lot A, lu avec `readHeating()` de `src/lib/heating.ts`), `partner`,
`partnerInfo` (contact public du partenaire, `src/lib/partner.ts`), `kitProgress` (lot A), `surveysSent` (lot C).
Toujours via `storage` (résiste à la navigation privée). Rien de ce stockage n'est envoyé au serveur, sauf le
code partenaire et la langue (compteurs anonymes, questionnaire), le logement et le chauffage (questionnaire).

### URL — `src/routes.ts`

`/` accueil, `/b/<partenaire>` QR du kit, `/kit`, `/kit/<équipement>`, `/kit/bravo` (7 sur 7), `/aide`,
`/aide/<entrée>`, `/ecogestes` (onglet « Astuces »), `/q` et `/q/<partenaire>` questionnaire,
`/qui-sommes-nous`, `/admin…` back-office. Les QR `/b/…` et `/q/…` sont comptés (`qr_kit`, `qr_survey`).

## Façon de travailler

1. Branche `lot-x/sujet` depuis `main`, petits commits, PR vers `main`.
2. `npm run check` passe en local ; la CI (types, lint, tests, build, tests de la base) passe sur la PR.
3. Une personne relit et fusionne. Les agents ne fusionnent pas et ne relisent pas les PR des autres lots.
4. Base locale avec la Supabase CLI (l'offre gratuite n'a pas de branches de base).
5. Commits et PR en français. Pas de secret dans le dépôt.
6. Tests : un test unitaire à côté de toute logique (calcul d'économies, validation, agrégats).

## Décisions encore ouvertes (ne pas trancher seul)

- Le CCAS voit-il les remarques libres ? Pour l'instant **non** (`partner_stats` ne les renvoie pas).
- Durée du questionnaire : 45 s visés.
- Progression gardée sur le téléphone : acceptée pour le pilote, à annoncer dans l'app.
- Nom de domaine ou adresse `.vercel.app`. Durée de conservation des réponses.
- Arabe sans drapeau national dans le sélecteur (lettre « ع ») : à valider par l'équipe.
