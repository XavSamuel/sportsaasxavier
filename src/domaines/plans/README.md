# Plans

Calendrier d’entraînement, prévu contre réalisé, et plans vers un objectif.
Tables : `seances_prevues`, `seances_modeles`, `plans`.

- `prevue.ts` : une séance prévue, lecture et contrôle du formulaire.
- `programme.ts` : les exercices ou intervalles bâtis d’avance, prêts à partir.
- `prevues.ts` : lecture et écriture dans la base (serveur seulement).
- `modele.ts`, `modeles.ts` : bibliothèque de séances à reprendre, et sa table.
- `calendrier.ts` : associe les séances prévues et faites, le même jour ou à
  deux jours près.
- `objectif.ts` : une course, ou garder la forme.
- `reglages.ts` : ce que Xavier choisit pour son plan, et leurs bornes.
- `niveau.ts` : point de départ, mesuré sur les vraies séances.
- `demande.ts` : rassemble tout pour un plan (jours occupés, date de début).
- `generer.ts` : construit le plan, avec ses garde-fous ; `gabarits.ts` écrit le
  contenu des séances.
- `verifier.ts` : relit le plan terminé avant de l’enregistrer.
- `plans.ts` : plan en cours, dans la base (serveur seulement).

Voir `docs/decisions/0010-plans-generes.md` et `0012-batir-puis-partir.md`
et `0015-bibliotheque-de-seances.md`.
