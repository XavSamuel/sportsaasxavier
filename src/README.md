# Code de l’app

| Dossier | Contenu |
| --- | --- |
| `app/` | Les écrans et routes (Next.js App Router) : un dossier par écran (`connexion/`, et dans `(app)/` les écrans avec la barre d’onglets : accueil, `bilan/`, `seances/`, `plan/`, `nutrition/`, `sante/`, `reglages/`), et `api/` pour les routes serveur. |
| `composants/` | Morceaux d’interface réutilisables (boutons, cartes, graphiques). |
| `domaines/` | La logique par sujet, sans interface : `entrainements/`, `plans/`, `nutrition/`, `sante/`, `conseils/`. Lecture et écriture en base, calculs (charge, macros…). |
| `integrations/` | Le lien avec l’extérieur : `coros/` (MCP COROS, synchro) et `fit/` (lecture des fichiers FIT). |
| `lib/` | Outils communs : `acces/` (code d’accès, Face ID / Touch ID) et `supabase/` (client de la base, côté serveur seulement). |
| `proxy.ts` | Protège toutes les pages derrière le code d’accès. |
