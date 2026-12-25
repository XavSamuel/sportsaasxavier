# 0007 — Mesures de santé COROS et accueil réel

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Il n’y a pas de fichier FIT pour le sommeil, la VFC, la FC repos et la
récupération : ces chiffres n’existent que dans le texte libre du MCP. COROS a
aussi renommé des outils le 17 décembre 2026, et sa documentation publique ne
montre presque pas d’exemples de réponses.

## Décision

- À chaque synchro, l’app demande à COROS la liste de ses outils et essaie les
  noms connus, anciens et nouveaux. Elle couvre les 7 derniers jours.
- Un chiffre n’est gardé que s’il suit un nom connu, avec une valeur plausible.
  Sinon la mesure reste vide : jamais de valeur devinée.
- Les réglages affichent, après « Synchroniser maintenant », ce qui a été lu et
  le texte de COROS, pour corriger la lecture. Ce texte n’est pas enregistré.
- Une panne côté santé ne bloque pas les séances.
- Table `mesures_sante` existante, source `coros` : aucune migration.
- Accueil, bilan et santé ne montrent plus d’exemples. Sans donnée, ils le
  disent. Plan et nutrition gardent les exemples et leur avis « Démo ».

## Conséquences

- La récupération est celle du moment : une valeur par jour, la dernière reçue.
- VO2max, charge et poids sont retirés de l’écran Santé en attendant une source.
- À vérifier avec le vrai compte : la lecture des quatre mesures.
