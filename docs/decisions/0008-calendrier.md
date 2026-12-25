# 0008 — Calendrier des entraînements

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

L’onglet Plan montrait une semaine d’exemple. Il faut voir ses vraies séances
jour par jour, et ajouter, modifier, déplacer ou enlever celles qui viennent.
La création automatique de plans n’est pas encore décidée.

## Décision

- Le calendrier lit `seances_prevues` et `seances`, en vue semaine ou mois.
  Une séance ajoutée à la main n’a pas de `plan_id`. Un plan généré plus tard
  écrira dans la même table et s’affichera sans changer les écrans.
- Une séance faite répond à une séance prévue le même jour, dans le même sport
  (trail, course et randonnée se valent). Ce lien est calculé à l’affichage :
  `seances.seance_prevue_id` reste vide.
- Sans montre, on coche la séance à la main (`statut` = `faite`). Une séance
  passée sans réponse s’affiche « Pas faite », sans rien écrire dans la base.
- Le dénivelé prévu va dans `structure` (`{"denivele_m": 650}`), ce qui évite
  une migration. Les étapes d’une séance pourront s’y ajouter (`etapes`).
- Déplacer une séance = changer son jour dans le formulaire.
- Les séances faites viennent de la montre : elles se consultent, sans plus.

## Conséquences

- Aucune migration à appliquer.
- L’objectif et le plan proposé restent un exemple, gardé sur l’appareil :
  accepter un plan ne remplit pas encore le calendrier.
- L’envoi des séances à la montre reste à faire.
