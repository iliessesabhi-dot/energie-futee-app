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

- Vercel : relier le dépôt, variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`,
  `SUPABASE_ANON_KEY`, `CRON_SECRET`. Le cron quotidien `/api/keepalive` évite la pause de Supabase Free.
- Supabase : région Europe, `supabase db push` pour appliquer `supabase/migrations/`. Inscriptions
  publiques désactivées : comptes du back-office créés par invitation, puis une ligne dans `staff`.
- GitHub : secrets `SUPABASE_URL` et `SUPABASE_ANON_KEY` pour l'action de secours `keepalive.yml`.
- Sauvegarde : export SQL régulier (l'offre gratuite n'a pas de restauration à un instant donné).
