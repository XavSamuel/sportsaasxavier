# 0009 — Coach du dimanche, par calculs

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Le bilan montrait des totaux, sans dire quoi en faire. Il faut des
constats utiles, qui mènent à une action dans le calendrier. Xavier veut un bilan
en chiffres, pas en texte. Pas d’IA pour
l’instant.

## Décision

Quatre règles, dans `src/domaines/conseils/`. Un constat au plus par sujet,
les alertes d’abord. Une règle se tait quand les données ne suffisent pas.

| Sujet | Règle | Données minimales |
| --- | --- | --- |
| Charge | Sortie de course plus longue de plus de 10 % (et 2 km) que le maximum des 30 jours d’avant ; sinon temps +30 % ou dénivelé +40 % par rapport aux 4 semaines d’avant, et au-dessus de chacune | 4 courses en 30 jours, ou 3 semaines actives sur 4 |
| Intensité | Moins de 70 % du temps de course sous 80 % de la FC max, sur 4 semaines | 4 courses, 2 h, 80 % des fichiers relus |
| Progression | Allure à FC égale, 100 m de montée comptés comme 1 km ; écart de 4 % ou plus, 4 semaines contre les 8 d’avant | 3 sorties comparables de chaque côté |
| Équilibre | Sport prévu puis sauté au moins 2 fois et une fois sur deux ; sinon sport habituel absent depuis 7 jours | 4 séances prévues passées, ou présence 3 semaines sur 4 |

- Le seuil de 10 % vient d’une étude sur 5 200 coureurs
  (https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110) : c’est le saut d’une
  seule sortie qui va avec les blessures, pas la hausse de la semaine. Les
  deux constats sont donc distincts.
- Le repère de 80 % facile vient de la littérature sur l’endurance
  (https://pmc.ncbi.nlm.nih.gov/articles/PMC4621419/). Les autres seuils sont des
  choix prudents, à ajuster à l’usage.
- La FC max est celle que la montre a vue (deuxième plus haute séance, tenue
  30 s). Si elle semble trop basse pour être vraie, la règle se tait.
- Le temps par fréquence cardiaque va dans `fichiers_fit.donnees` (`tempsFc`).
  Les fichiers déjà importés sont relus depuis le stockage à la fin des synchros,
  sans rien redemander à COROS.
- Un constat = un grand chiffre, son écart et des barres comparées. Une étiquette
  courte, pas de phrase. Un bouton seulement quand il y a quelque chose à changer.
- Une action ouvre le formulaire du calendrier déjà rempli : rien n’est ajouté
  sans validation.

## Conséquences

- Aucune migration à appliquer.
- Rien sur la récupération (la montre est rarement portée la nuit) ni sur la
  nutrition (pas encore de vraies données).
- Les séances sautées ne donneront un constat qu’après quelques semaines de
  calendrier.
- Une IA pourra plus tard reformuler ces constats sans changer les calculs.
