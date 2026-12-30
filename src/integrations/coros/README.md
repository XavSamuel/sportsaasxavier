# Intégration COROS

Connexion au MCP officiel COROS et synchro des séances. Voir la décision
[0006](../../../docs/decisions/0006-synchro-coros.md) (séances) et
[0007](../../../docs/decisions/0007-sante-coros.md) (santé) et
[0014](../../../docs/decisions/0014-envoi-montre.md) (envoi à la montre).

| Fichier | Rôle |
| --- | --- |
| `oauth.ts` | Autorisation OAuth 2.0 (PKCE) et renouvellement des jetons |
| `mcp.ts` | Appel d’un outil du MCP |
| `reponses.ts` | Lecture du texte renvoyé par COROS |
| `synchro.ts` | Liste les activités et importe les nouveaux fichiers FIT |
| `sante.ts` | Récupère sommeil, VFC, FC repos et récupération |
| `reponses-sante.ts` | Lecture prudente de ces mesures dans le texte |
| `seance-coros.ts` | Traduit une séance prévue pour COROS, et dit si la montre est à jour |
| `envoi.ts` | Envoie les séances prévues au calendrier COROS |
| `depot.ts` | Lecture et écriture dans Supabase (jetons, verrou, séances) |
| `connexion.ts` | Assemble le tout : `synchroniser()` et `envoyerALaMontre()` |

Les routes sont dans `src/app/api/coros/` : `connecter`, `retour`, `synchro`.
