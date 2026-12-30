# 0013 — Animations

- **Date** : 2026-12-30
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Xavier veut une app animée, d’après les règles du skill `ui-animation`, mais
trouve aussi les chargements trop longs. Une animation ne doit donc jamais
faire attendre.

## Décision

- **CSS d'abord**, dans `src/app/mouvement.css`. Aucune bibliothèque ajoutée.
- **Un seul script**, `src/composants/reactions.tsx`, pour ce que le CSS ne sait
  pas faire : après un geste, ce qui arrive monte, ce qui reste glisse à sa place,
  un chiffre qui change bat. Il observe toute l’app, donc un nouvel écran est
  animé sans rien ajouter. `data-mouvement="non"` en écarte une zone.
- **Un envoi en cours se voit** : le bouton porte `aria-busy` et un reflet y passe.
- **Pas de `<ViewTransition>` entre les pages** : la transition suivante attend
  la fin de la précédente, et le bouton retour n’est pas animé. En CSS, un écran
  gardé caché par Next rejoue son entrée quand on y revient.
- **Le mouvement dit quelque chose** : les rayures brillent pendant l’attente,
  la semaine glisse du côté où on va, les barres se remplissent, le bouton
  s’enfonce, les trois dernières secondes battent avec le bip.
- **La fantaisie va aux moments rares** : l’objet de l’en-tête fait un geste, et
  la fin de séance a droit aux rayures et au coup de tampon.
- **Durées** : 120 ms au toucher, 180 à 340 ms pour un écran, moins de 700 ms
  pour un graphique. Seul le tour du chrono (900 ms) dépasse, hors du chemin.
- **« Réduire les animations »** sur l’iPhone : un fondu, aucun déplacement.

## Conséquences

- `Attente` doit rester juste après `Entete` pour que les rayures s’animent.
- Un nouvel objet d’en-tête reçoit un `nom` ; sans règle à lui, il se balance.
- À vérifier sur un vrai iPhone : les essais sont faits dans Chromium.
