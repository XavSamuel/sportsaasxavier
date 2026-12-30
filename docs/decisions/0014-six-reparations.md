# 0014 — Six réparations de l’évaluation

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

L’évaluation du 30 décembre a trouvé six défauts qui nuisent à la confiance dans
l’app. Xavier a accepté de les réparer avec l’envoi des séances à la montre.

## Décision

1. **Faite un autre jour.** Une séance prévue, passée et pas faite se relie à une
   séance libre du même sport, à deux jours près. Le même jour passe toujours en
   premier, puis le sport exact, puis le jour le plus proche. La paire s’affiche
   au jour où elle a été faite, avec le jour prévu. Une séance encore à venir
   n’est jamais reliée d’avance : elle disparaîtrait du programme.
2. **Ressenti.** Une réponse par jour, enregistrée au toucher. « Crevé »,
   aujourd’hui ou hier, devient un constat du coach : il propose d’alléger et
   n’ajoute plus aucune séance.
3. **Réseau coupé.** `src/lib/reseau.ts` transforme la coupure en message. Le
   formulaire reste rempli, on touche de nouveau le bouton.
4. **Pause.** Après 7 jours sans rien, le coach demande « C’était voulu ? ». Oui :
   il se tait jusqu’à la prochaine séance. Il se tait aussi pendant une pause du
   plan, et ne compte pas comme sautées les séances manquées pendant une pause.
5. **Douleur à la jambe.** Pendant une pause « sans course », la muscu du plan
   devient « Haut du corps », 30 min, sans aucun exercice de jambes.
6. **Montée.** Avertissement quand la plus grosse semaine du plan reste sous 60 %
   de la montée voulue : celle de la sortie longue visée, à la pente de la course.
   Même seuil que pour la distance ; c’est un choix prudent, à ajuster.

## Conséquences

- Aucune migration, donc rien à faire dans Supabase. Ressenti et pauses vont dans
  `mesures_sante`, avec `source` = `ressenti` (`score_recuperation` par quarts :
  25 à 100) ou `pause` (la date seulement). Ces lignes ne se mêlent pas aux
  mesures de la montre, lues avec `source = 'coros'`.
- `seances.ressenti` reste libre pour l’effort d’une séance, de 1 à 10.
- Si le réseau coupe après la réception mais avant la réponse, réessayer peut
  ajouter une séance prévue en double ; elle s’enlève du calendrier.
- Un plan déjà au calendrier garde ses séances : la muscu change quand on ajuste
  le plan.
