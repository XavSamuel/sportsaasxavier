# 0004 — Skills de design dans le dépôt

- **Date** : 2026-12-21
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

L’agent Design UI/UX a besoin de repères communs, disponibles pour tous les
agents qui travaillent sur ce dépôt.

## Décision

Les skills sont copiés dans `.claude/`, donc versionnés avec le code.

| Skill | Version | Source | Licence |
| --- | --- | --- | --- |
| Impeccable | 4.13.16 | installeur npm officiel `impeccable` | Apache 2.0 |
| Oil UI, Oil UX, Oil Motion Effect | 0.37.0 | archive `oil-ui-main.zip` (commit `456e6cf`) | MIT |

- Les contrôles automatiques d’Impeccable sont dans `.claude/settings.json`
  (partagé), pas dans `settings.local.json` (propre à un poste).
- Oil UI est copié sans ses tests, ses images de README ni son script de mise à
  jour (`check_update`), qui contacte `ui.oiloil.org`. Son `SKILL.md`, laissé tel
  quel, mentionne encore ce script ; l’étape est facultative.

## Conséquences

- Les contrôles d’Impeccable lancent un programme tiers sur la machine, sans
  bac à sable, au démarrage, après chaque modification de fichier et en fin de
  réponse. Il est téléchargé depuis les versions GitHub d’Impeccable au premier
  lancement, et sa somme de contrôle est vérifiée.
- Pas de mise à jour automatique : Impeccable avec `npx impeccable update`,
  Oil UI en recopiant une nouvelle archive, chaque fois dans une PR.
- `PRODUCT.md` (contexte produit d’Impeccable) reste à écrire avec
  `/impeccable init`.
