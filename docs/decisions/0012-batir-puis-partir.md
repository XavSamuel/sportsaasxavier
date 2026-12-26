# 0012 — Bâtir la séance, puis partir

- **Date** : 2026-12-26
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

L’écran de départ (0011) mélangeait deux moments : choisir ses exercices, et
s’entraîner. Xavier veut bâtir et planifier d’avance, puis seulement partir.

## Décision

- **Bâtir** se fait dans le calendrier : exercices, séries, répétitions et charges,
  ou étapes d’intervalles. Les dernières charges sont proposées.
- **La séance prête** (`/plan/seance/[id]`) se regarde. Modifier est un autre écran.
- **Partir** ouvre directement le plein écran. « En liste » reste un choix.
  Le bouton est aussi à l’accueil et dans l’onglet Séances.
- Une seule séance à la fois : une séance en cours se reprend, elle n’est jamais
  remplacée par un nouveau départ.
- Les séances écrites en texte par le plan partent aussi : `programmeDe` lit le
  texte quand rien n’a été bâti.
- La séance d’où l’on est parti est notée faite, au jour où elle a eu lieu. Le
  calendrier lui donne alors la vraie séance, même si deux muscus sont prévues.

## Conséquences

- Aucune migration : le programme va dans `seances_prevues.structure`, à côté du
  dénivelé.
- Une muscu libre, sans rien bâtir, reste possible depuis l’onglet Séances.
