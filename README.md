# Énergie Futée — application

PWA d'accompagnement des bénéficiaires du kit Énergie Futée : fiches de pose des 7 équipements,
dépannage, écogestes et aides, questionnaire anonyme à 3 mois, et back-office (association, CCAS).

Stack : React + TypeScript + Vite, Tailwind CSS 4, vite-plugin-pwa, i18next (7 langues dont l'arabe),
Supabase (Postgres, Auth par lien e-mail, RLS), Vercel Hobby.

## Démarrer

```bash
npm install
cp .env.example .env.local
npm run db:start        # base Supabase locale (Docker)
npm run dev
```

Règles pour contribuer, contrats partagés et répartition des lots : **[AGENTS.md](AGENTS.md)**.

## Mise en ligne

- Supabase : projet `energie-futee` (Paris, offre gratuite). URL et clé publique dans `src/config.ts`
  (publiques par nature, la sécurité est dans les règles RLS). Migrations : `supabase db push`.
- Vercel : projet `energie-futee-app`, relié à `main`. Réglages dans `vercel.json` (Vite, `dist`,
  redirections, cron quotidien `/api/keepalive` contre la pause de Supabase Free). `CRON_SECRET` facultatif.
- GitHub : l'action `keepalive.yml` refait le même appel chaque jour, en secours.
- Back-office : le super-admin se connecte sur `/admin` avec son e-mail ; les autres comptes sont créés
  depuis l'écran « Créer un compte » (profil admin association ou partenaire).
- E-mails de connexion : le service intégré de Supabase n'écrit qu'aux membres de l'équipe Supabase.
  Pour les partenaires, brancher un SMTP gratuit (Brevo) dans Authentication > SMTP.
- Sauvegarde : export SQL régulier (l'offre gratuite n'a pas de restauration à un instant donné).
