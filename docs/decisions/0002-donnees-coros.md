# 0002 — Données COROS : MCP officiel

- **Date** : 2026-12-21
- **Statut** : acceptée

## Contexte

L’API Partenaire COROS est réservée aux plateformes. Le Bluetooth direct
n’est pas possible (protocole non public). Strava demande désormais un
abonnement pour les apps API perso.

## Décision

Les données de la COROS PACE 4 viennent du MCP officiel COROS (libre-service,
OAuth 2.0). Plan B : import de fichiers FIT.

## Conséquences

- Pas de webhook : une tâche planifiée interroge le MCP toutes les heures.
- Premier test de l’étape COROS : vérifier qu’on récupère bien les fichiers FIT.
