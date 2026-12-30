# 0014 — Envoi des séances prévues à la montre

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier planifie sa semaine dans l’app et veut la retrouver sur sa COROS. Le MCP
officiel permet de créer une séance à une date (`createScheduledWorkout`) et de la
corriger (`updateScheduledWorkout`), pour la course, le trail et le vélo, jusqu’à
90 jours d’avance. Il ne permet ni de déplacer ni d’enlever une séance.

## Décision

- **Un bouton, jamais un envoi automatique.** La carte « Sur ta montre », dans la
  semaine, montre l’état de chaque séance à venir et envoie tout d’un toucher.
- **Une séance = des étapes COROS.** Des intervalles deviennent échauffement, bloc
  répété et retour au calme ; le reste, une seule étape en distance ou en durée.
  Le dénivelé et les notes vont dans la description.
- **En trail, une durée devient une étape libre**, que Xavier termine avec le
  bouton de la montre : COROS refuse les durées pour ce sport. L’échauffement et
  le retour y sont des étapes d’effort libres, car COROS y exige une distance.
- **Pas de double.** `seances_prevues.coros_id` garde le jour, le numéro COROS, une
  empreinte du contenu et si COROS a confirmé. C’est noté avant l’appel : sans
  réponse, la séance passe « À vérifier » et n’est renvoyée qu’à sa demande, ou marquée présente s’il l’a vue chez COROS.
- L’envoi partage le verrou de la synchro (le jeton de renouvellement ne sert
  qu’une fois) et attend jusqu’à 20 secondes qu’elle finisse. Le verrou se prend en
  deux essais : un filtre `or` avec une mise à jour échoue sur certaines versions de
  PostgREST ([Supabase](https://github.com/orgs/supabase/discussions/47332)).

| Code | Valeurs |
| --- | --- |
| `sportType` | 1 course, 2 vélo, 5 trail |
| `sectionType` | 1 échauffement, 2 effort, 3 récup, 4 retour au calme |
| `targetType` | 1 distance (m), 2 temps (s), 3 montée (m), 4 libre |
| Bloc répété | `intervalGroup`, `repeats` (20 au plus), `sets` |

Sources : [guide des outils COROS](https://github.com/coroslab/coros-mcp/blob/main/docs/en/tools.md),
[limite du trail](https://github.com/coroslab/COROS-MCP/issues/19) et le schéma relevé
par [CorosLink](https://github.com/JunAkerBuilds/coroslink) le 2026-09-21.

## Conséquences

- Aucune migration : `coros_id` et `envoyee_coros` existaient déjà.
- Pas encore essayé avec le vrai compte de Xavier : les codes viennent d’autres
  projets, et le format de la réponse n’est pas garanti. Sans numéro lisible, une
  séance modifiée se corrige dans l’app COROS.
- Une séance déplacée est recréée au nouveau jour ; l’app demande d’enlever
  l’ancienne dans l’app COROS. Une séance enlevée, ou remplacée par un plan
  ajusté, y reste aussi.
- Natation et muscu restent dans l’app. Aucune zone cardio n’est envoyée.
