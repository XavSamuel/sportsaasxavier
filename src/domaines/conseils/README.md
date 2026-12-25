# Conseils

Le coach du dimanche : jusqu’à quatre constats en chiffres, un par sujet,
avec au besoin un bouton vers le calendrier. Des calculs seulement, sans IA. Les seuils et leurs
sources sont dans `docs/decisions/0009-coach-du-dimanche.md`.

- `conseils.ts` : appelle les quatre règles, les trie par importance et
  choisit le jour des séances proposées.
- `charge.ts`, `intensite.ts`, `progression.ts`, `equilibre.ts` : une règle par
  sujet. Une règle renvoie `null` quand les données ne suffisent pas.
- `constat.ts` : types et outils communs.
- `donnees.ts` : lecture dans la base (serveur seulement).
