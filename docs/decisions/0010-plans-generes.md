# 0010 — Plans générés : des règles, et l’IA pour comprendre les demandes

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier veut ajouter une course, ou juste garder la forme, recevoir un plan et
l’ajuster par des questions. Il a choisi « Règles + IA Claude » : un plan souple
qui comprend ses phrases, avec des règles qui bloquent les hausses trop brusques.

## Décision

**Les règles construisent le plan** (`src/domaines/plans/generer.ts`), à partir
des séances des 8 dernières semaines. Même demande, même plan.

| Garde-fou | Limite |
| --- | --- |
| Une sortie | +10 % (ou 1 km) sur la plus longue des 30 jours d’avant |
| Temps de course par semaine | +10 % sur la plus grosse des 4 semaines d’avant |
| Dénivelé par semaine | +15 % sur la plus grosse des 4 semaines d’avant |
| Séances dures | 2 par semaine au plus, sortie longue comprise |
| Repos | 1 jour par semaine au moins, et la veille de la course |

`verifier.ts` relit chaque plan avant de l’enregistrer. Le seuil d’une sortie
suit la même étude que la fiche 0009 ; les autres sont des choix prudents. Pour de
petits volumes, un plancher s’applique : 5 km, 60 min, 100 m.

**L’IA traduit une phrase en réglages** (`src/integrations/claude/`). « Mal au
genou » devient une période sans course ; « je veux nager le mardi », un jour fixe.
Elle n’écrit aucune séance : une erreur de sa part ne peut pas dépasser les
garde-fous. Xavier voit le plan changer avant de l’accepter et peut annuler.

- Modèle : Claude Opus 5.6, environ 0,04 $ US par phrase. Si le modèle décline
  une demande, un autre modèle prend le relais.
- Partent chez Anthropic : la phrase, l’objectif, les réglages, le temps moyen
  par semaine et la plus longue sortie. Pas les séances. Ce modèle demande une
  conservation de 30 jours chez Anthropic.
- Sans `ANTHROPIC_API_KEY`, le champ libre est caché et les boutons font le reste.

**Le calendrier de Xavier passe d’abord.** Le plan ne remplit que des jours libres.
Une séance du plan modifiée à la main lui appartient ensuite (`plan_id` vide) et
survit à tout ajustement. Ajuster ou retirer un plan n’enlève que ses séances à
venir ; les séances passées ou cochées restent.

## Conséquences

- Aucune migration : `plans.objectif` (texte) garde en JSON l’objectif, les
  réglages et la date de départ. Un seul plan à la fois.
- Un nouveau plan commence lundi ; un plan ajusté, le jour même, sans rattraper
  les séances manquées.
- « Garder la forme » dure 8 semaines, puis se prolonge d’un bouton.
- Le plan ne s’adapte pas tout seul : il se recalcule quand Xavier l’ajuste.
- Une séance du plan supprimée à la main peut revenir au prochain ajustement.
- L’envoi à la montre reste à faire.
