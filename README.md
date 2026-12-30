# Sport

App perso de suivi sportif : entraînements multisport (trail surtout), plans
d’entraînement, nutrition avec macros, et données de la montre COROS PACE 4.
Un seul utilisateur, protégé par un code d’accès, avec Face ID / Touch ID en
option.

- **Interface** : Next.js 16 (App Router, TypeScript), installable sur l’iPhone
  comme une app (PWA).
- **Base de données et fichiers** : Supabase (Postgres + stockage privé des
  fichiers FIT).
- **Hébergement** : Vercel, déploiement automatique à chaque changement sur GitHub.

**Mettre l’app en ligne** : suivre [docs/guides/mise-en-ligne.md](docs/guides/mise-en-ligne.md).

> Ce dépôt est public : aucune donnée perso (séances, repas, fichiers FIT) ni
> aucune clé ne doit y entrer. Tes données vivent dans Supabase.

## Structure

```
docs/                  Savoir du projet
  plan-de-projet.md    Le plan validé
  decisions/           Une fiche par décision importante
  guides/              Mise en ligne, installation sur l’iPhone
design/                Travail de l’agent Design
  maquettes/           Écrans validés
  systeme/             Couleurs, typo, composants de référence
src/
  app/                 Écrans et routes (un dossier par écran, api/ pour le serveur)
  composants/          Morceaux d’interface réutilisables
  domaines/            Logique par sujet : entrainements, plans, nutrition, sante
  integrations/        coros (MCP COROS, synchro), fit (fichiers FIT) et claude (IA)
  lib/                 acces (code, Face ID) et supabase (client serveur)
  proxy.ts             Protège toutes les pages derrière le code d’accès
supabase/migrations/   Schéma de la base, un fichier SQL par changement
tests/                 Tests automatiques (même rangement que src/)
public/                Icônes de l’app
.claude/               Skills de design des agents (Impeccable, Oil UI) et contrôles auto
.github/workflows/     Vérifications automatiques à chaque PR
```

Chaque dossier a son propre `README.md` qui explique ce qu’il contient.

## Comment l’app parle à la base

Le navigateur ne parle **jamais** directement à Supabase. Toutes les lectures
et écritures passent par le serveur Next.js (composants serveur, actions
serveur, routes `/api`), avec la clé secrète Supabase. La sécurité au niveau
des lignes (RLS) est activée sur toutes les tables **sans aucune règle** : la
clé publique de Supabase ne donne donc accès à rien.

## Schéma de la base

Défini dans [`supabase/migrations/`](supabase/migrations). Unités : mètres,
secondes, grammes ou kg, kcal. La liste de départ des sports est insérée par
la première migration (elle doit exister en production aussi).

| Table | Contenu |
| --- | --- |
| `sports` | Liste extensible (trail, course, natation, muscu, vélo, randonnée, autre) |
| `seances` | Séances réalisées : date, sport, durée, distance, dénivelé, FC, charge, ressenti, source (COROS, manuel, import FIT) |
| `fichiers_fit` | Fichier FIT brut (stockage privé `fichiers-fit`) et données extraites, lié à une séance |
| `series_muscu` | Exercice, répétitions, charge, lié à une séance |
| `plans` | Plan en cours : objectif et réglages (JSON), dates de début et de fin |
| `seances_prevues` | Séances d’un plan : structure, statut (prévue, faite, sautée, déplacée), envoyée à COROS ou non |
| `seances_modeles` | Bibliothèque : séances gardées pour être reprises, sans date |
| `aliments` | Valeurs pour 100 g (kcal, protéines, glucides, lipides…), code-barres, source |
| `recettes`, `recette_ingredients` | Recettes et leurs ingrédients en grammes |
| `repas`, `repas_elements` | Repas du jour (déjeuner, dîner, souper, collation, pendant l’effort) et ce qu’on y a mangé |
| `objectifs_nutrition` | Cibles de calories et macros par type de journée |
| `mesures_sante` | Poids, VFC, FC repos, sommeil, récupération, ressenti du jour, pauses déclarées |
| `connexion_coros`, `echecs_coros` | Jetons et état de la synchro COROS (une ligne), activités impossibles à importer |
| `cles_acces` | Clés Face ID / Touch ID enregistrées (une par appareil) |

## Développement local

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # tests automatiques
npm run build       # build de production
```

### Modifier la base

Chaque changement de schéma est un nouveau fichier SQL dans
`supabase/migrations/` (nom : `AAAAMMJJHHMMSS_description.sql`). Ne jamais
modifier une migration déjà appliquée. Pour appliquer les migrations depuis
l’ordinateur plutôt que par le SQL Editor :

```bash
npx supabase login
npx supabase link --project-ref <id-du-projet>   # visible dans l’URL Supabase
npx supabase db push
npm run db:types   # régénère les types TypeScript de la base
```
