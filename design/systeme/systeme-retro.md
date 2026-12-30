# Système de design « Rétro fitness »

Référence visuelle : https://claude.ai/artifact/BoatzXLU1SHLM3Baz5R9Lj (pages « Rétro fitness » et « Dimanche et objectif »).

## Couleurs
| Rôle | Nom | Valeur |
| --- | --- | --- |
| Fond de page | Crème | #F4EAD5 |
| Fond des cartes | Papier | #FBF4E4 |
| Texte, contours, barre d'onglets | Marine | #182643 |
| Texte secondaire | Gris chaud | #5A5446 |
| Accent 1, trail | Orange | #E8642C |
| Accent 2, natation | Moutarde | #F2B33D |
| Accent 3, muscu | Bleu | #2C6FB7 |

### Identité de chaque section

On doit savoir où on est sans lire le titre. Chaque section a sa couleur, son motif d'en-tête, son écusson (l'objet dans un rond) et son onglet assorti.

| Section | Couleur | Motif | Écusson | Rayures |
| --- | --- | --- | --- | --- |
| Accueil, bilan, réglages | Crème | Aucun | Objet libre, sans rond | Orange, moutarde, bleu |
| Séances | Orange | Couloirs de piste | Espadrille ou haltère | Orange qui pâlit |
| Plan | Marine et moutarde | Cases de calendrier | Kettlebell | Moutarde et crème |
| Nutrition | Moutarde | Pois de nappe | Pomme | Moutarde qui pâlit |
| Santé | Bleu | Battements de coeur | Chaussette | Bleu qui pâlit |

- L'ombre des boutons, les liens et la sélection prennent la couleur de la section.
- Dans le code : `src/app/sections.css` et `src/composants/section.tsx`, posés par le `layout.tsx` de chaque section.

### Règle d'usage dans les chiffres

**Un écran, une couleur.** Vive pour maintenant, claire pour avant ou pour la moyenne.

| Écran | Vive | Moyenne | Claire |
| --- | --- | --- | --- |
| Santé, récup | Bleu | `#7BA6D4` | `#B9D1EA` |
| Bilan, coach | Orange | `#F09A70` | `#F8CDB3` |
| Plan, phases | Marine | Moutarde | `#FAE0A3` |
| Nutrition | Ocre `#D08A1A` | Moutarde | `#FAE0A3` |

- Seule exception : les sports gardent toujours leur couleur (à pied orange, natation et vélo moutarde, muscu bleu), avec leur nom à côté.
- À surveiller et bravo : un signe (`!`, coche), pas une couleur.
- Tendances, textes et chiffres : marine. Pas de gris ni de beige pour les données.
- Dans le code : `fond-valeur`, `fond-milieu`, `fond-repere`, réglés par section (`theme-orange` pour le bilan).

### Couleurs de l'entraînement en cours

La couleur du fond dit dans quel moment on est, en muscu comme en intervalles.

| Moment | Fond | Texte |
| --- | --- | --- |
| Récup, et rien d'autre | Bleu | Papier |
| Effort | Orange | Marine |
| Effort, un exercice sur deux en muscu | Brique `#B93D18` | Papier |
| Échauffement | Moutarde | Marine |
| Retour au calme, fin | Marine | Crème |

- Dans le code : classes `moment--*`.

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
- Bouton secondaire : fond `--second` (moutarde, ou la teinte claire de la section), texte marine.
- Bouton discret : fond papier, pour annuler, débrancher, se déconnecter.
- Sélection (segments, puces, choix) : `--second`. Étapes, curseur et jour choisi : `--accent`.
- Titre de carte : `titre-section` pour des chiffres, Shrikhand pour un nom ou un message. `etiquette` seulement sous un chiffre ou au-dessus d'un champ.
- Bandeau de carte : fond plein, couleur de l'écran ou du sport, avec texte en étiquette.
- Séparateurs internes : pointillés marine 2 px.
- Barres et jauges : contour marine, remplissage couleur ; rayures diagonales moutarde pour la progression vers l'objectif, à la couleur du sport pour le dénivelé.
- Cibles tactiles : 44 px minimum.

## Objets vintage (SVG en trait marine 3 px, aplats)
Chrono, espadrille de course, haltère, kettlebell, chaussette tube à rayures, pomme, bidon. Un objet par en-tête d'écran, à droite du titre, dans un écusson rond pour les sections.

## Navigation
Barre d'onglets marine en bas : Accueil, Séances, Plan, Nutrition, Santé. Onglet actif à la couleur de sa section.

## Mouvement
Court et franc, comme du matériel de gym : ça s'enfonce, ça glisse, ça tamponne. Les effets marqués sont réservés aux moments rares. Règles et durées : `docs/decisions/0013-animations.md` ; code : `src/app/mouvement.css`.
