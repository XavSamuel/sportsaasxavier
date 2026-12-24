# Outils des agents

Skills de design, chargés automatiquement par Claude Code dans ce dépôt.

| Dossier ou fichier | Contenu |
| --- | --- |
| `skills/impeccable/` | Conception, critique et finition d’interfaces : `/impeccable <commande>` |
| `skills/oil-ui/` | Direction visuelle, comparaison de styles, contrôle par captures |
| `skills/oil-ux/` | Parcours utilisateur, avant de dessiner l’écran |
| `skills/oil-motion-effect/` | Animations et transitions |
| `agents/` | Sous-agents utilisés par Impeccable |
| `settings.json` | Contrôles de design automatiques d’Impeccable (hooks) |

Ces fichiers viennent de projets tiers : ne pas les modifier à la main.
Provenance, versions et mise à jour : voir la fiche
[`0004-skills-design.md`](../docs/decisions/0004-skills-design.md).

Pour couper les contrôles automatiques : `/impeccable hooks off`.
