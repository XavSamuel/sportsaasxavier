# 0015 — Glisser une séance vers un autre jour

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Changer une séance de jour demandait d’ouvrir son formulaire. Xavier veut la
garder appuyée et la glisser, en vue semaine seulement.

## Décision

- **Aucune bibliothèque** : le geste tient dans `src/app/(app)/plan/glisser.ts`.
- **Appui de 350 ms au doigt** : assez long pour laisser défiler la page, plus
  court que le menu d’iOS. À la souris, on glisse tout de suite.
- **Seule une séance pas encore faite se déplace.** Une séance faite garde son jour.
- Près du haut ou du bas de l’écran, la page défile toute seule. Lâchée hors
  d’un jour, la séance revient à sa place.
- La séance est à son nouveau jour sans attendre la base ; en cas d’échec, elle
  revient et un message le dit.
- Comme une modification au formulaire, un déplacement sort la séance de son plan.
- COROS ne déplace pas une séance déjà envoyée (fiche 0014) : l’app dit à quel jour
  la montre l’a encore et quoi faire. Rien n’est renvoyé sans le bouton.

## Conséquences

- Aucune migration.
- Pour passer à une autre semaine, ou au clavier, le formulaire reste le chemin.
- Essayé dans Chromium avec un écran d’iPhone simulé, pas encore sur un vrai iPhone.
