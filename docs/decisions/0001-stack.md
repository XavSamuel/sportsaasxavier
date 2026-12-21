# 0001 — Stack : Next.js en PWA, Supabase, Vercel

- **Date** : 2026-12-21
- **Statut** : acceptée

## Contexte

App perso, un seul utilisateur, sur iPhone et ordinateur, budget visé 0 $.

## Décision

- Next.js (TypeScript) en application web installable sur l’iPhone (PWA).
- Supabase pour la base Postgres et le stockage des fichiers FIT.
- Vercel pour l’hébergement, déploiement automatique depuis GitHub.
- Une app iPhone native (Expo) seulement plus tard, si on veut Apple Santé.

## Conséquences

- Tout est gratuit au départ.
- Pas d’accès à Apple Santé tant qu’il n’y a pas d’app native.
