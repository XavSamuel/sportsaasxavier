# 0013 — Écrans prêts avant le toucher

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier trouve les chargements trop longs. Mesure en local (fausse base, 80 ms de
délai par requête et 80 ms de réseau) : chaque onglet relisait toute la base à
chaque visite, même quittée dix secondes plus tôt, et montrait son écran
d’attente environ 300 ms.

## Décision

- **Les lectures de la base sont gardées 15 minutes dans la mémoire du téléphone**
  (`"use cache: private"`, profil `ecran` de `next.config.ts`). Rien n’est gardé
  sur le serveur. Next peut donc précharger les onglets avec leurs vraies données.
- **Toute action serveur qui écrit appelle `donneesChangees()`** avant de
  rediriger. La synchro COROS passe par `router.refresh()`, qui vide aussi tout.
- **Une panne passe par `noterPanne()`** : elle n’est jamais préchargée ni gardée.
- **Le serveur tourne à Montréal** (`yul1` dans `vercel.json`), à côté de la base
  (Canada Central), au lieu de Washington par défaut.
- Le coach ne lit plus que les temps par fréquence cardiaque, pas les fichiers
  de séance entiers.

## Limites

- Un ajout fait sur un autre appareil, ou la synchro planifiée de la nuit, peut
  mettre jusqu’à 15 minutes à paraître dans une app déjà ouverte. Rouvrir la page
  relit tout.
- La toute première ouverture attend encore la base.
- Ouvrir l’app lance quelques lectures de plus, pour préparer les onglets.
