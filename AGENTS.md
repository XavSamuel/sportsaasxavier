# Consignes pour les agents

- Écrire en français : code métier, noms de tables, interface et documentation.
- Explorer le code avec **Graphify** en priorité (définitions, appels, impact,
  tests) ; lire les fichiers directement seulement quand Graphify ne suffit pas.
- Une branche et une PR par fonctionnalité. Ne jamais fusionner soi-même.
- Respecter la structure décrite dans `README.md` (chaque dossier a son
  `README.md`). Logique métier dans `src/domaines/<sujet>/`, liens externes dans
  `src/integrations/`, écrans dans `src/app/`, maquettes dans `design/`.
- App mono-utilisateur, sans comptes, protégée par un code d’accès et Face ID /
  Touch ID (`src/lib/acces/`, `src/proxy.ts`). Une action serveur importée par
  une page publique doit vérifier la session elle-même.
- Supabase n’est appelé que côté serveur (`src/lib/supabase/serveur.ts`) ; la
  RLS est activée sans règle sur toutes les tables. Toute nouvelle table doit
  aussi activer la RLS.
- Schéma : uniquement par nouvelles migrations dans `supabase/migrations/`.
- Une décision importante = une fiche dans `docs/decisions/`.
- Dépôt public : aucune donnée perso ni clé dans le dépôt.
- Avant une PR : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
