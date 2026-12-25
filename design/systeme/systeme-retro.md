# Système de design « Rétro fitness »

Référence visuelle : https://claude.ai/artifact/BoatzXLU1SHLM3Baz5R9Lj (pages « Rétro fitness » et « Dimanche et objectif »).

## Couleurs
| Rôle | Nom | Valeur |
| --- | --- | --- |
| Fond de page | Crème | #F4EAD5 |
| Fond des cartes | Papier | #FBF4E4 |
| Texte, contours, barre d'onglets | Marine | #1B2A4A |
| Texte secondaire | Gris chaud | #5A5446 |
| Accent 1, trail | Orange | #E8642C |
| Accent 2, natation | Moutarde | #F2B33D |
| Accent 3, muscu | Bleu | #2C6FB7 |

### Règle d'usage dans les chiffres

Dans un chiffre, un graphique ou une jauge, **une couleur vive veut dire un sport**, jamais autre chose.

| Ce qu'on montre | Couleur |
| --- | --- |
| Séances, temps par sport, calendrier | Couleur du sport (à pied : orange, natation et vélo : moutarde, muscu : bleu) |
| Valeur actuelle : récup, VFC, sommeil, volume, macros, coach | Marine |
| Repère ou passé auquel on la compare | Sable `#DCCBA6` (intermédiaire : taupe `#96897A`) |
| À surveiller, bravo | Pastille avec un signe (`!` sur marine, coche sur crème), pas une couleur |
| Bandeau de carte | Couleur du sport si la carte parle d'une séance, sinon marine |

Le moutarde sert aussi aux boutons secondaires et à la sélection. Au plus une carte pleine moutarde par écran. Les rayures, les objets et les ombres gardent toute la palette.

- Rayures : 3 bandes horizontales orange, moutarde, bleu (7 px sous l'en-tête, 4 px au-dessus de la barre d'onglets).
- Texte sur orange ou moutarde : marine. Texte sur bleu ou marine : crème. Pas de texte blanc ni crème sur orange (contraste insuffisant).

## Typographie
- Titres d'écran et de carte : Shrikhand (écriture 70s), 40 px pour les écrans, 22 à 26 px dans les cartes.
- Étiquettes : Archivo élargi (font-stretch 125 %), gras 700, 11 px, majuscules, interlettrage 0,12 em.
- Chiffres : Archivo élargi, gras 800, chiffres tabulaires.
- Texte courant : Archivo 400 à 700, 13 à 16 px.

## Formes
- Carte : fond papier, contour marine 2,5 px, coins 18 px, ombre décalée pleine 4 px 4 px marine (orange pour l'élément mis en avant).
- Bouton principal : fond marine, texte crème en majuscules, ombre décalée orange 3 px.
- Bouton secondaire : fond moutarde, texte marine.
- Sélection (segments, puces) : moutarde ; choix fort : orange.
- Bandeau de carte : fond plein, marine ou couleur du sport, avec texte en étiquette.
- Séparateurs internes : pointillés marine 2 px.
- Barres et jauges : contour marine, remplissage couleur ; rayures diagonales orange et moutarde pour la progression vers l'objectif, à la couleur du sport pour le dénivelé.
- Cibles tactiles : 44 px minimum.

## Objets vintage (SVG en trait marine 3 px, aplats)
Chrono, espadrille de course, haltère, kettlebell, chaussette tube à rayures, pomme, bidon. Un objet par en-tête d'écran, à droite du titre.

## Navigation
Barre d'onglets marine en bas : Accueil, Séances, Plan, Nutrition, Santé. Onglet actif en moutarde.
