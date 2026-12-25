# Claude (IA)

Traduit une phrase libre (« je veux nager le mardi ») en réglages du plan.
Serveur seulement, clé dans `ANTHROPIC_API_KEY`. Sans clé, l’app marche avec les
boutons.

- `comprendre.ts` : la demande, le format de réponse attendu, les erreurs.

L’IA ne crée aucune séance : `domaines/plans/generer.ts` s’en charge, avec ses
garde-fous. Voir `docs/decisions/0010-plans-generes.md`.
