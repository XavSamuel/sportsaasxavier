# 0015 — Bibliothèque de séances

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier veut enregistrer les séances qu’il crée et les réutiliser. Jusqu’ici, il
fallait retrouver une ancienne séance dans le calendrier et la copier.

## Décision

- Une table à part, `seances_modeles` : même contenu que `seances_prevues`, sans
  date ni statut. Une séance gardée ne peut donc pas se mêler au calendrier, aux
  totaux ni à l’envoi à la montre.
- Une séance reprise est une **copie**. La changer au calendrier ne touche pas à la
  bibliothèque, et l’inverse non plus.
- Trois façons de garder : l’interrupteur du formulaire, le bouton d’une séance
  prévue, ou la créer directement dans la bibliothèque.
- Trois façons de reprendre : toucher un des sept prochains jours, choisir un autre
  jour dans le formulaire, ou partir des raccourcis de « Nouvelle séance ».
- Garder deux fois le même contenu ne crée pas de double. Deux séances du même nom
  mais au contenu différent sont deux variantes, gardées toutes les deux.

## Conséquences

- **Une migration à passer** : `20261230000000_seances_modeles.sql`. Avant, l’app
  marche comme d’habitude et la page de la bibliothèque dit qu’il reste une étape.
- Les charges gardées ne suivent pas la progression : Xavier les met à jour
  lui-même dans la bibliothèque.
- Une séance déjà faite (muscu libre, montre) ne se garde pas encore directement.
