# 0005 — Interface « Rétro fitness » sur données d’exemple

- **Date** : 2026-12-24
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Les maquettes « Rétro fitness » sont validées, mais la synchro COROS, la
création de plans et la nutrition ne sont pas encore construites.

## Décision

- Les écrans sont codés maintenant, avec les chiffres des maquettes. Ils vivent
  dans `src/domaines/<sujet>/exemples.ts`, derrière des fonctions `lire…()` : on
  remplacera leur contenu par des lectures Supabase sans toucher aux écrans.
- Chaque écran affiche « Démo : chiffres d’exemple ». Un bouton dont l’action
  n’existe pas encore le dit (`ActionAVenir`) au lieu de faire semblant.
- Le parcours « nouvel objectif » garde les réponses dans le navigateur
  (`localStorage`), en attendant la table `plans`.
- Le dimanche, l’accueil devient le bilan de la semaine. Les dates sont
  calculées dans le fuseau `America/Toronto` (`src/lib/dates.ts`).
- CSS simple, sans bibliothèque d’interface : variables et classes dans
  `src/app/globals.css`.

## Écarts avec les maquettes

- Texte de 11 px minimum (10 px par endroits dans les maquettes) et papier au
  lieu de crème sur le bleu, pour un contraste suffisant.
- Écrans ajoutés, sans maquette : liste des séances, réglages (Face ID,
  déconnexion), version ordinateur.

## À faire quand les données seront branchées

- Remplacer les fichiers `exemples.ts`.
- Passer `DONNEES_EXEMPLE` à `false` dans `src/composants/base.tsx`.
