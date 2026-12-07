# Propositions marketing retenues : plan d'implémentation

> **Pour les agents :** sous-compétence requise : superpowers:subagent-driven-development (recommandé) ou
> superpowers:executing-plans. Étapes à cocher (`- [ ]`).

**But :** appliquer les propositions 2, 3, 4, 5, 7, 8.2, 10, 11, 12 et 17 de la revue marketing du 7 déc. 2026.

**Architecture :** le lot 0 a posé les contrats (commit « Lot 0 : contrats des propositions marketing ») : migration,
types, clés de stockage, routes, `src/lib` (compteurs, contact du partenaire, chauffage, langue du téléphone),
`src/ui` (pictogrammes, contact, jauge), contenus et textes français. Chaque lot code ensuite **dans son seul
dossier** en consommant ces contrats ; les traductions et la base de production suivent.

**Stack :** React 19 + TypeScript + Vite 8 + Tailwind 4, i18next, Supabase (Postgres, RLS, RPC), Vitest, Playwright.

**Spec :** Claude Doc « Propositions marketing écologie pour l'app » (https://claude.ai/artifact/14C4QNhWNpCgKQE3CbgztT).
Choix de l'utilisateur du 7 déc. : 2, 3, 4, 5, 7, 8.2, 10, 11, 12, 17. **Non retenues, à ne pas coder :** 1 (les euros
fictifs restent), 6, 8.1, 8.3, 9, 13, 14, 15, 16.

## Contraintes globales

- AGENTS.md s'applique : propriété des dossiers, tokens (pas de `#hex`), propriétés logiques (`ms-`, `ps-`,
  `start-`…, jamais `ml-`/`mr-`/`left-`/`right-`), cibles de 48 px (`min-h-touch`), texte ≥ 16 px, phrases de
  10 mots au plus, `Card` sur un seul niveau, arabe en RTL (`<bdi dir="ltr">` pour les nombres).
- Aucune donnée personnelle de bénéficiaire. Compteurs sans identifiant, au jour près, par `trackEvent()`.
- Pas de points, badges ni classements ; pas de culpabilisation ; « repère », pas « règle ».
- Ne jamais renommer un id publié (nœuds FAQ, équipements, valeurs d'options du questionnaire).
- Textes : clés déjà écrites en français dans `locales/fr/` par le lot 0. **N'ajoutez une clé qu'en cas de
  besoin réel**, en français, dans le fichier de votre écran, et signalez-la dans votre compte rendu. Ne touchez pas
  aux autres langues (sauf suppression de clés, lot B).
- `npm run check` vert avant chaque commit. Commits en français, petits, avec les deux lignes de fin :
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` et
  `Claude-Session: https://claude.ai/code/session_01TBwz6Pq82kdKkv9THvYfks`.

## Contrats du lot 0 à utiliser (déjà dans le dépôt)

| Besoin | Contrat |
| --- | --- |
| Chauffage du foyer | `HEATING_TYPES`, `HeatingType` (`src/types/domain.ts`) ; `readHeating()`, `saveHeating()`, `isCollective()` (`src/lib/heating.ts`) ; clé de stockage `heating` |
| Compteurs | `trackEvent(event, { equipment?, once? })` (`src/lib/track.ts`) ; `AppEvent` = `qr_kit`, `qr_survey`, `fiche_open`, `installed`, `uninstalled`, `survey_open`, `survey_sent` (les QR sont déjà comptés dans `App.tsx`) |
| Contact du partenaire | `usePartnerPublic(): PartnerPublic \| null`, `hasContact(p)` (`src/lib/partner.ts`) ; composant `PartnerContact` (`src/ui`) ; `PartnerContact` (champs `contact_phone`, `contact_hours`, `contact_place`) dans `src/types/domain.ts` |
| Pictogrammes | `EquipmentIcon` (`src/ui`) |
| Jauge | `Gauge` avec `start` (« Kit reçu ») |
| Économies | `estimateSavings(installed, housing, heating)` (`src/lib/content.ts`) exclut joint, bas de porte et thermomètre en chauffage collectif |
| Contenus | `Equipment.minutes`, `tools?`, `twoPeople?`, `heating?`, `gainCollective?`, `extra?` (`{ level, text, contact? }`), `video?` ; `EcoTip.season?`, `equipment?`, `heatingControl?` ; `equipements` est trié par `order` (thermomètre, sablier, bloc de prises, ampoule, robinet, bas de porte, joint) |
| Routes | `ROUTES.bravo` (`/kit/bravo`), `ROUTES.apropos` (`/qui-sommes-nous`), `QR_SURVEY_PATH(code)` |
| Base | `submit_response(..., p_heating)`, `partner_stats` → `by_heating`, table `app_events` (lecture association), colonnes de contact de `partners` |

## Points de vigilance (Review Focus)

1. Hors connexion : `trackEvent` ne bloque rien ; le contact du partenaire s'affiche depuis la copie du téléphone.
2. Sans partenaire (QR générique, `/q` sans code) : aucun « CCAS » écrit en dur, pas de bloc de contact vide.
3. Arabe : nouveaux écrans sans `ml`/`mr`/`left`/`right`, nombres et téléphones en `<bdi dir="ltr">`.
4. Décocher puis recocher le 7e équipement : l'écran Bravo s'ouvre à chaque passage à 7 sur 7, sans boucle.
5. Pas de voix pour la langue (souvent l'albanais) : pas de bouton « Écouter ».

---

## Lot A — parcours kit (`src/features/kit/` seulement)

Textes : `accueil:heating.*`, `common:about`, `kit:received`, `kit:easyFirst`, `kit:duration` (`{{n}}`), `kit:noTool`,
`kit:twoPeople`, `kit:savings.titleCollective`, `kit:savings.emptyCollective`, `kit:sheet.listen`,
`kit:sheet.stopListening`, `kit:sheet.video`, `kit:sheet.videoLabel`, `kit:bravo.*`, `kit:reminder.*`.

### A1. Accueil : chauffage et lien « Qui sommes-nous » (propositions 5 et 17)
- [ ] Sous le choix du logement, un `fieldset` « Votre chauffage » (`accueil:heating.title`), 4 boutons dans l'ordre
  de `HEATING_TYPES`, en **2 colonnes**, même style que le logement, `aria-pressed`. Une touche = `saveHeating(h)`.
  Facultatif : « Commencer » marche sans choix. État initial `readHeating()`.
- [ ] « Repartir de zéro » efface aussi le chauffage (`resetKit()` retire la clé `heating`).
- [ ] Lien « Qui sommes-nous ? » (`common:about`) vers `ROUTES.apropos`, en bas près de la mention de confidentialité.
- [ ] Remplacer `usePartnerName` par `usePartnerPublic()?.name` (supprimer `usePartnerName.ts`).
- [ ] Tests (`kit.test.tsx`) : choisir « Chaudière chez moi » garde `boiler` ; « Repartir de zéro » l'efface ;
  la RPC simulée `get_partner_public` donne « Kit remis par : CCAS de Mulhouse ».

### A2. Progression : compteurs et 7 sur 7 (propositions 4 et 10)
- [ ] `progress.ts` : `export function isComplete(p: KitProgress): boolean` (les 7 posés), testée.
- [ ] `useKitProgress().set` et `.toggle` appellent `trackEvent(value ? 'installed' : 'uninstalled', { equipment: id })`
  **seulement si la valeur change**, et renvoient `true` quand ce changement amène à 7 sur 7.
- [ ] Tests : cocher deux fois la même case n'envoie qu'un événement ; décocher envoie `uninstalled`.

### A3. Mon kit (propositions 4, 5, 8.2)
- [ ] Au-dessus de la liste, « Commencez par les 4 plus faciles » (`kit:easyFirst`), affiché tant qu'un des 4
  premiers n'est pas posé.
- [ ] Chaque ligne : sous le titre, `Environ {{n}} min · Sans outil` (ou les outils `tr(e.tools)`) à la place des
  caractéristiques (gardées sur la fiche) ; badge « À poser à deux » si `twoPeople` ; badge sécurité inchangé.
- [ ] `Gauge` avec `start={t('received')}`.
- [ ] `Savings` reçoit `heating` : en chauffage collectif, titre `savings.titleCollective`, montant par
  `estimateSavings(installed, housing, heating)` ; s'il ne reste aucun équipement compté, `savings.emptyCollective`.
- [ ] Cocher le 7e équipement depuis la liste ouvre `ROUTES.bravo`.
- [ ] Carte « Votre avis à 3 mois » : sous « Donner mon avis », le lien « Ajouter un rappel à mon agenda » (A6) et
  sa phrase d'aide `kit:reminder.hint` en gris.
- [ ] Tests : la liste commence par le thermomètre ; « Kit reçu » visible ; 2 badges « À poser à deux » ; en
  chauffage collectif, le titre change et le joint ne compte pas ; cocher le 7e mène à « Bravo ! ».

### A4. Fiche (propositions 4, 5, 7, 10, 12)
- [ ] Sous les caractéristiques : durée et outils (comme la liste) et badge « À poser à deux ». **Pas de `<li>` en
  plus** : le test e2e compte 3 éléments de liste (les étapes).
- [ ] `extra` sous les étapes : `Notice` de niveau `extra.level` (titre `common:safety` si `alert`) ; si
  `extra.contact` et `hasContact(partner)`, `<PartnerContact partner={partner} />` dans l'encadré.
- [ ] Gain : `gainCollective` si `isCollective(readHeating())` et qu'il existe, sinon `gain`.
- [ ] `trackEvent('fiche_open', { equipment: id, once: true })` à l'ouverture de chaque fiche.
- [ ] « Posé chez moi » qui amène à 7 sur 7 ouvre `ROUTES.bravo`.
- [ ] Bouton « Écouter » / « Arrêter » (A7) en tête de la colonne des étapes.
- [ ] Vidéo : si `equipment.video`, bouton « Voir la vidéo » ; au clic seulement, `<video src muted loop playsInline
  autoPlay controls preload="none" aria-label={t('sheet.videoLabel')}>`. Rien n'est chargé avant le clic.
  (Aucune vidéo n'existe encore : tester avec un équipement simulé.)
- [ ] Tests : chauffage collectif → gain du thermomètre « 19 °C : le bon repère… » ; bloc de prises → encadré
  d'alerte avec « box » ; thermomètre + contact gardé (`partnerInfo`) → bouton « Appeler » ; `log_app_event`
  appelé une fois pour `fiche_open` même après un nouveau rendu.

### A5. Écran Bravo (proposition 4) — `Bravo.tsx`, route `kit/bravo` avant `kit/:equipmentId`
- [ ] Si les 7 ne sont pas posés : `<Navigate to={ROUTES.kit} replace />`.
- [ ] En-tête `kit:bravo.title`, retour vers Mon kit ; grande coche verte (`text-ok`) ; `bravo.text` ;
  « Et maintenant ? » (`bravo.next`) avec : `bravo.habit`, le lien agenda (A6), lien « Voir les astuces » vers
  `ROUTES.ecogestes`, bouton `bravo.back`. `TabBar` en pied. Ni confettis, ni points, ni badge.
- [ ] Test : avec 7 posés, « Bravo ! » et le lien agenda sont visibles ; avec 6, retour à Mon kit.

### A6. Rappel dans l'agenda (proposition 8.2) — `reminder.ts`, rien n'est envoyé au serveur
- [ ] `buildReminderIcs({ now, summary, description, url, uid }: { now: Date; summary: string; description: string;
  url: string; uid: string }): string` : VCALENDAR 2.0 (`PRODID:-//Energie Futee//Rappel//FR`), un VEVENT le
  **jour `now` + 90 jours à 18 h 00, heure locale flottante** (`DTSTART:AAAAMMJJT180000`, sans `Z` ni `TZID`), 30 min,
  `SUMMARY`, `DESCRIPTION` (texte + lien), `URL`, un `VALARM` `ACTION:DISPLAY` `TRIGGER:PT0M`. Fin de ligne `\r\n`,
  échappement RFC 5545 (`\\`, `;`, `,`, retour à la ligne → `\n`), lignes repliées à 75 octets.
- [ ] `reminderHref(ics: string): string` → `data:text/calendar;charset=utf-8,` + `encodeURIComponent(ics)`.
- [ ] `surveyUrl(origin: string, partner: string | null): string` → `origin + QR_SURVEY_PATH(partner)` ou
  `origin + ROUTES.questionnaire`.
- [ ] Composant `ReminderLink` : `<a href download="energie-futee-rappel.ics">` avec `kit:reminder.action`, texte
  `kit:reminder.summary` et `kit:reminder.description` (`{{url}}`) dans la langue de l'app.
- [ ] Tests (`reminder.test.ts`) : `now` = 10 janv. 2027 → `DTSTART:20270410T180000` ; lien présent ; `\r\n` ;
  virgule échappée ; aucune ligne de plus de 75 octets.

### A7. « Écouter » (proposition 12) — `speech.ts`
- [ ] `SPEECH_LANG: Record<Lang, string>` = `fr-FR`, `en-GB`, `ar`, `tr-TR`, `sq-AL`, `de-DE`, `ro-RO`.
- [ ] `pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null` : voix dont `lang`
  commence par le code de la langue (`ar` accepte `ar-SA`…), la voix locale (`localService`) d'abord.
- [ ] `speechText(e: Equipment, lang: Lang, gain: I18nText): string` : titre, consigne, étapes 1 à 3, `extra`,
  gain, séparés par des points.
- [ ] Hook `useSpeech(lang)` : `available` seulement si `window.speechSynthesis` existe **et** `pickVoice` trouve une
  voix (écouter `voiceschanged`) ; `speak(text)`, `stop()`, `speaking` ; `cancel()` au démontage et au changement
  de fiche. Bouton masqué si `!available`.
- [ ] Tests : `pickVoice` (pas de voix albanaise → null ; `ar-SA` pour `ar`) ; `speechText` contient les 3 étapes.

---

## Lot B — dépannage et astuces (`src/features/aide/` seulement)

### B1. « Mon problème n'est pas réglé » (proposition 7)
- [ ] Remplacer l'encadré « Contactez le CCAS » par :
  1. un bloc bordé `border-2 border-bleu` « Montrez cet écran à votre conseiller » (`aide:showScreen`) avec
     `aide:equipment` puis le nom de l'entrée en `text-2xl`, et, si le nœud est une réponse, `aide:problem` puis son
     titre en `text-xl` ;
  2. « Qui peut vous aider ? » (`aide:whoCanHelp`) : `<PartnerContact>` si `hasContact(partner)` ; sinon le nom du
     partenaire s'il est connu puis `aide:noContact` ;
  3. le lien « Voir les aides » existant.
- [ ] Supprimer les clés `contactCcas` et `notSolvedText` des 7 fichiers `locales/*/aide.json`.
- [ ] Tests (`aide.test.tsx`) : avec contact gardé (`partnerInfo`), « Appeler » et le nom du partenaire ; sans
  partenaire, `aide:noContact` ; jamais le mot « CCAS » dans ce bloc ; `log_faq_view` toujours appelé.

### B2. Le geste de la semaine (proposition 11) — `lib/weeklyTip.ts`
- [ ] `seasonOf(date: Date): 'winter' | 'summer'` : mai à septembre = été, sinon hiver.
- [ ] `weekIndex(date: Date): number` : nombre de semaines (lundi) depuis le lundi 5 janv. 1970, en date locale.
- [ ] `pickWeeklyTip(tips: EcoTip[], ctx: { date: Date; installed: EquipmentId[]; heating: HeatingType | null }):
  EcoTip` : garde les gestes de la saison (ou sans saison), ceux liés à un équipement **posé** (ou sans
  équipement), sans `heatingControl` en chauffage collectif ; prend `eligibles[weekIndex % eligibles.length]` ;
  repli sur `tips[0]`.
- [ ] En haut de l'écran Astuces, avant l'étiquette énergie : une carte « Le geste de la semaine »
  (`ecogestes:weekly.title`) avec l'icône et le texte du geste. La liste complète reste en dessous.
  Équipements posés : `useKitProgress()` de `../kit/progress` (lecture seule) ; chauffage : `readHeating()`.
- [ ] Tests (`weeklyTip.test.ts`) : en juillet, jamais de geste d'hiver ; geste « sablier » seulement si le
  sablier est posé ; en chauffage collectif, jamais `nuit` ; même semaine → même geste ; semaine suivante → geste
  suivant. `aide.test.tsx` : titre « Astuces » et « Le geste de la semaine » visibles.

---

## Lot C — questionnaire (`src/features/questionnaire/` seulement)

- [ ] Réponses en images (proposition 2) : dans `QuestionField`, pour une option dont `value` est un `EquipmentId`,
  `<EquipmentIcon id className="size-7 shrink-0 text-bleu" />` entre la coche et le libellé.
- [ ] Chauffage (proposition 5) : `sendResponse` reçoit `heating: HeatingType | null` et l'envoie en `p_heating` ;
  l'écran passe `readHeating()`.
- [ ] Merci (proposition 7) : `questionnaire:thanks.text` (sans « CCAS ») puis, si `usePartnerPublic()` connaît le
  partenaire, `questionnaire:thanks.partner` avec `{{partner}}`.
- [ ] Compteurs (proposition 10) : `trackEvent('survey_open', { once: true })` quand la première question
  s'affiche ; `trackEvent('survey_sent')` après un envoi réussi.
- [ ] Tests : pictogramme présent pour `ampoule`, absent pour une option ordinaire ; `sendResponse` appelé avec le
  chauffage gardé ; ligne du partenaire au merci ; `survey_open` une fois, `survey_sent` après l'envoi.

---

## Lots D et E — back-office (`src/features/admin/tableau/` et `src/features/admin/editeur/` seulement)

### D1. Chauffage dans le bilan (proposition 5)
- [ ] `labels.ts` : `HEATING_LABELS` = électrique « Radiateurs électriques », `boiler` « Chaudière individuelle »,
  `collective` « Chauffage collectif », `dont_know` « Ne sait pas », `unknown` « Non renseigné ».
- [ ] `stats.ts` : `heatingBars(stats: PartnerStats): Bar[]` (même forme que `housingBars`), testée.
- [ ] `StatsView` : panneau « Chauffage » à côté de Logement et Langue (bilan PDF compris).
- [ ] Export Excel : bloc « Chauffage » dans la synthèse ; colonne « Chauffage » dans la feuille des réponses
  (`ResponseRow.heating`, `fetchResponses` lit `heating`).

### D2. Parcours dans l'app (proposition 10, association seulement, comme la FAQ)
- [ ] `api.ts` : `fetchAppEvents(scope): Promise<{ event: AppEvent; equipment: string | null; happened_on: string }[]>`
  (toutes les pages, filtres partenaire et dates sur `happened_on`).
- [ ] `stats.ts` : `journeyStats(rows)` → `{ totals: Record<AppEvent, number>; byEquipment: { id: EquipmentId;
  fiche_open: number; installed: number; uninstalled: number }[] /* ordre d'affichage des équipements */;
  weeks: { week: string /* lundi AAAA-MM-JJ */; installed: number; qr_kit: number }[] }`, testée.
- [ ] `components/JourneyView.tsx` : titre « Parcours dans l'app », tuiles (QR du kit scannés, fiches ouvertes,
  poses cochées moins décochées, questionnaires ouverts, questionnaires envoyés), tableau par équipement, barres
  « Poses cochées par semaine », note : « Compteur anonyme, sans identifiant : un foyer qui ouvre 5 fois compte
  5 fois. Une case cochée n'est pas un équipement posé : lisez des tendances. » Masqué s'il n'y a aucun événement.
- [ ] `useDashboard` : lit les compteurs avec la FAQ (association seulement) ; Excel : feuille « Parcours ».

### E1. Contact du partenaire (proposition 7)
- [ ] `rules.ts` : `checkPartnerContact(v: { phone: string; hours: Partial<Record<Lang, string>>; place: string }):
  string[]` : téléphone vide ou `^\+?[0-9][0-9 .-]{5,19}$` (« Numéro de téléphone invalide : chiffres, espaces,
  points ou tirets. ») ; lieu ≤ 200 caractères ; horaires : français obligatoire dès qu'une traduction est remplie,
  280 caractères au plus. Plus `toPartnerContact(v): PartnerContact` (champs vides → `null`, traductions vides
  retirées). Testées.
- [ ] `api.ts` : `listPartners()` lit aussi les 3 champs et renvoie `(Partner & PartnerContact)[]` ;
  `updatePartnerContact(id: string, c: PartnerContact)`.
- [ ] `Partners.tsx` : dans chaque carte, « Contact pour les familles » : Téléphone, Horaires (`I18nFields`,
  facultatif), Lieu, bouton « Enregistrer le contact ». Aide : « Montré aux familles quand un problème n'est pas
  réglé, sur la fiche thermomètre et sur la page Qui sommes-nous. Mettez un numéro où quelqu'un répond. »
- [ ] Test d'écran (`screens.test.tsx`) : l'enregistrement appelle `updatePartnerContact` avec des valeurs nettoyées.

---

## Lot F — contenus, traductions, page « Qui sommes-nous » (agent principal et agent de traduction)

- [x] Textes français, contenus (ordre, durées, outils, consignes, gestes d'été, FAQ « Que compte
  l'application ? »), page `src/features/apropos/` (lot 0).
- [ ] Traductions en, ar, tr, sq, de, ro : les 27 clés d'écran manquantes, toutes les nouvelles clés, les textes
  français modifiés (`common:nav.ecogestes`, `ecogestes:title`, `accueil:reset.question`, `questionnaire:thanks.text`,
  `appli.qr`), les nouveaux contenus (`content/*.json`), le questionnaire de production.
- [ ] `docs/videos-de-pose.md` : mode d'emploi du tournage (proposition 12).
- [ ] Aimant de frigo et autocollant « Le soir : clic » prêts à imprimer (proposition 11), dans les fichiers du projet.

## Lot G — tests de bout en bout (agent principal)

- [ ] Mettre à jour `tests/e2e` : « Contactez le CCAS » remplacé ; ordre des fiches ; onglet « Astuces » ; RPC
  simulées `get_partner_public` et `log_app_event`.
- [ ] Nouveaux tests : chauffage gardé ; Bravo à 7 sur 7 ; lien agenda ; langue du téléphone (`locale: 'ar-MA'`) ;
  `log_app_event` sur fiche ouverte ; contact du partenaire sur « pas réglé ».

## Production (agent principal, après les tests)

- [ ] Appliquer la migration 0400 sur Supabase (`energie-futee`).
- [ ] Questionnaire « Bilan à 3 mois » (proposition 3, comme dans l'éditeur) : Q1 « Quels équipements sont en place
  chez vous ? » (options dans l'ordre de l'app, + « Aucun pour l'instant ») ; nouvelle Q2 « Un équipement n'est pas
  posé ? Pourquoi ? » (facultative, choix multiples : tout est posé, trop difficile, pas adapté au logement, pas eu
  le temps, enlevé car gênant, autre) ; nouvelle Q3 « Le soir, vous éteignez le bloc de prises ? » (jamais, parfois,
  presque tous les soirs) ; confort (visages) ; nouvelle Q5 « Conseilleriez-vous ce kit à un proche ? » (oui, non) ;
  remarque libre facultative en dernier ; « Vos factures ont-elles baissé ? » désactivée (elle a une réponse).
  Les 7 langues partout.
