# 0011 — Entraînement en cours : plein écran, séries et doublons

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier veut suivre sa muscu et ses intervalles sur son iPhone, avec au choix une
vue plein écran très épurée : l’exercice, le temps, un petit texte pour la suite,
et un fond qui change avec l’exercice. La saisie muscu n’enregistrait rien.

## Décision

- **Deux vues, une seule séance.** Plein écran et liste lisent le même état
  (`muscu-en-cours.ts`, `intervalles.ts`), gardé sur l’appareil jusqu’à
  l’enregistrement. Verrouiller, recharger ou perdre le réseau ne perd rien.
- **Tout part de l’heure**, jamais d’un compteur : après un écran verrouillé, les
  intervalles retombent sur la bonne étape. L’écran reste allumé en plein écran
  quand l’iPhone le permet.
- **Muscu** : « Suivant » note la série et lance la récup. Le fond change avec
  l’exercice, entre deux tons chauds. Un exercice au temps enchaîne tout seul.
- **Intervalles** : une couleur par sorte d’étape. Le bleu veut toujours dire récup,
  en muscu aussi. Le plan garde ses séances en
  texte libre ; `lireIntervalles` les traduit et l’écran montre le résultat,
  modifiable, avant de partir. Un effort en distance attend « Suivant ».
- **Doublons** : une séance notée dans l’app et enregistrée par la montre, même
  sport et même moment, devient une seule séance : celle de la montre, avec le nom,
  les notes et les séries de l’app. Vérifié à l’enregistrement et à chaque synchro.
- **Zones cardio** : cinq zones à 60, 70, 80 et 90 % de la FC max du coach (0009).

## Conséquences

- Aucune migration. `VERSION_DETAILS` fait relire les fichiers FIT des 100 derniers
  jours aux prochaines synchros, pour la courbe cardio et la cadence.
- Pas de son ni d’étape annoncée quand l’iPhone est verrouillé : une page web n’en
  a pas le droit.
- Le GPS de l’iPhone n’est pas utilisé : la montre reste la source de la distance.
- Charges en kilos.
