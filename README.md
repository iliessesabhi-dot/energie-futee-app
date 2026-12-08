# Énergie Futée — application

PWA d'accompagnement des bénéficiaires du kit Énergie Futée : fiches de pose des 7 équipements,
dépannage, écogestes et aides, questionnaire anonyme à 3 mois, et back-office (association, CCAS).

Stack : React + TypeScript + Vite, Tailwind CSS 4, vite-plugin-pwa, i18next (4 langues dont l'arabe),
Supabase (Postgres, Auth par mot de passe, RLS), Vercel Hobby.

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
- Back-office : connexion sur `/admin` par e-mail et mot de passe. Les comptes sont créés depuis l'écran
  « Créer un compte » avec un mot de passe provisoire, transmis par l'admin ; la personne le change à sa première
  connexion. Aucun e-mail Supabase n'est envoyé. La fonction `supabase/functions/staff-accounts` doit être
  déployée (`npx supabase functions deploy staff-accounts`) ; elle utilise la clé service_role fournie par Supabase.
  Authentication > Sign In / Providers : désactiver « Allow new users to sign up » (les comptes sont créés côté serveur).
- Sauvegarde : export SQL régulier (l'offre gratuite n'a pas de restauration à un instant donné).
