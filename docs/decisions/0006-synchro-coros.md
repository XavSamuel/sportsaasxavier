# 0006 — Synchro des séances COROS

- **Date** : 2026-12-25
- **Statut** : proposée (acceptée à la fusion de la PR)

## Contexte

Le MCP COROS (décision 0002) répond en texte écrit pour une IA, sans format
garanti. Il limite les fichiers FIT à 50 par 24 h et n’envoie pas de
notification. Vercel gratuit ne permet qu’une tâche planifiée par jour.

## Décision

- Du texte de COROS, on ne lit que l’identifiant, le sport et le nom d’une
  activité. Tous les chiffres viennent du fichier FIT, un format stable. Si la
  liste devient illisible, la synchro affiche une erreur au lieu d’ignorer des
  séances.
- La synchro part à l’ouverture de l’app (une fois par heure au plus), avec le
  bouton des réglages, et chaque nuit. Elle remplace la tâche horaire prévue.
- Historique de 90 jours, 15 séances par synchro. Une activité sans fichier
  lisible est abandonnée après 3 essais ; reconnecter la montre remet à zéro.
- Les jetons COROS sont chiffrés dans la table `connexion_coros`, avec une clé
  tirée de `SESSION_SECRET` : changer ce secret oblige à reconnecter la montre. Un verrou évite deux synchros en même temps : le jeton de
  renouvellement change à chaque usage.

## Conséquences

- Les écrans Séances montrent de vraies données. Accueil, bilan, plan, nutrition
  et santé gardent les exemples.
- Les zones cardio et la charge ne sont plus affichées dans une séance : on n’a
  pas encore vérifié que le fichier FIT de COROS les contient.
- À faire : mesures de santé (VFC, sommeil, FC repos), envoi des séances
  prévues à la montre.
