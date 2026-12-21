# Plan de projet — App sportive perso

> Copie du plan validé le 21 décembre 2026. Source vivante : le doc de planification du projet. Les décisions prises depuis sont dans [decisions/](decisions/).


On peut relier ta COROS PACE 4 sans demande de partenariat grâce au MCP officiel de COROS, et construire toute l’app gratuitement en application web installée sur ton iPhone. Rien n’a encore été créé : ce plan attend ton feu vert.

## Décisions à valider

- [x] **Source des données** : MCP COROS en voie principale, import de fichiers FIT en plan B, Strava écarté (section 1).
- [x] **iPhone** : commencer par une app web installée sur l’écran d’accueil (0 $), et faire l’app native (99 $ US/an, nécessaire pour Apple Santé) seulement plus tard si tu la veux.
- [x] **Stack** : Next.js + Supabase + Vercel, hébergement gratuit (section 2).
- [x] **Ordre des étapes** : fondations, COROS, suivi des entraînements, nutrition, plans. Veux-tu la nutrition plus tôt ?
- [x] **Équipe** : 6 agents spécialisés, 2 ou 3 actifs à la fois, une démo validée par toi à la fin de chaque étape (section 3).
- [x] **Comptes** : tu crées (ou m’autorises à guider la création de) tes comptes Supabase et Vercel, et tu connectes toi-même ton compte COROS.
- [x] **Feu vert** pour lancer l’agent Fondations.

## 1. Données de la COROS PACE 4

Voie principale recommandée : le **COROS MCP officiel**, en libre-service, sans demande de partenariat. Plan B : **import de fichiers FIT**, qui marche toujours, même si COROS change ses règles.

| Voie | Accès pour un usage perso | Ce qu’on obtient | Limites | Verdict |
| --- | --- | --- | --- | --- |
| [COROS MCP](https://support.coros.com/hc/en-us/articles/53181619102996) (`mcp.coros.com`) | Libre-service, OAuth 2.0, aucune approbation | Séances (avec fichier FIT), santé et récupération (VFC, sommeil, FC repos), charge d’entraînement, VO2max ; **écriture de plans et de séances** dans le calendrier COROS | Un seul utilisateur, pas de webhook (il faut interroger périodiquement), pas de GPX, pas de synchro bidirectionnelle | **Voie principale** |
| [API Partenaire COROS](https://support.coros.com/hc/en-us/articles/17085887816340-Submit-an-API-Application) | Réservée aux plateformes avec une base d’utilisateurs ; COROS redirige les individus vers le MCP | Webhooks, synchro bidirectionnelle, GPX | Demande par courriel, examen par COROS | Non pertinent |
| Import de fichiers FIT | Toujours possible : [export séance par séance](https://support.coros.com/hc/en-us/articles/360043975752-Exporting-Workout-Data-and-Uploading-to-3rd-Party-Apps) depuis l’app COROS, ou fichier FIT via le MCP | Données complètes seconde par seconde (FC, allure, GPS, dénivelé, tours) | Manuel si fait à la main | **Plan B**, et format de stockage de référence |
| [Apple Santé](https://support.coros.com/hc/en-us/articles/360041549551-Connecting-Apple-Health-with-COROS-App) (HealthKit) | Exige une app iPhone native | FC, sommeil, pas, distances course/vélo/natation | Sens unique COROS vers Santé ; les séances elles-mêmes ne sont pas listées | Complément plus tard (sommeil, pas), pas la source principale |
| [Strava API](https://communityhub.strava.com/developers-api-7/subscription-requirement-for-personal-api-apps-a-step-backwards-for-strava-as-an-activity-hub-14048) | Depuis octobre 2026, les apps API perso semblent réservées aux abonnés Strava payants (rapport d’un développeur, non confirmé officiellement) | Séances synchronisées depuis COROS | Abonnement, limites de requêtes, intermédiaire de plus | À éviter |

Points à retenir :

- Le MCP COROS est récent (lancé vers mai 2026). [Un test indépendant](https://the5krunner.com/2026/05/13/coros-mcp-ai-data/) signalait des pannes au lancement et des données surtout résumées ; la récupération des fichiers FIT, annoncée par [le dépôt officiel](https://github.com/coroslab/coros-mcp), est donc à vérifier en premier.
- Le même MCP peut aussi être branché directement à Claude : tu pourrais demander à Claude d’analyser tes séances avant même que l’app existe.
- Le Bluetooth direct entre l’iPhone et la montre n’est pas une option : le protocole COROS n’est pas public.

## 2. Architecture

Recommandation : une **application web installable sur l’iPhone (PWA)** et une base Supabase, hébergées gratuitement. Une vraie app iPhone native vient seulement si on veut Apple Santé, car elle coûte 99 $ US par an (compte développeur Apple).

### Stack recommandée

| Couche | Choix | Pourquoi | Coût |
| --- | --- | --- | --- |
| Interface web + iPhone | Next.js (React, TypeScript) en PWA, icône sur l’écran d’accueil | Un seul code pour le téléphone et l’ordinateur | 0 $ |
| Hébergement web | Vercel (offre gratuite) | Déploiement automatique à chaque changement sur GitHub | 0 $ |
| Base de données, connexion, fichiers | Supabase (Postgres, authentification, stockage des fichiers FIT) | Tout-en-un, offre gratuite suffisante pour 1 personne | 0 $ |
| Synchro COROS | Tâche planifiée (Supabase cron ou GitHub Actions) qui interroge le MCP COROS toutes les heures | Le MCP n’a pas de webhook | 0 $ |
| Lecture des fichiers FIT | Bibliothèque JavaScript du SDK FIT officiel | Format standard des montres | 0 $ |
| Aliments | Open Food Facts (codes-barres), Fichier canadien sur les éléments nutritifs, USDA FoodData Central | Bases ouvertes et gratuites, produits d’ici inclus | 0 $ |
| Plus tard : app iPhone native | Expo (React Native), réutilise le même backend | Lecture d’Apple Santé (sommeil, pas) | 99 $ US/an |

### Modèle de données (première version)

| Table | Contenu | Liens |
| --- | --- | --- |
| `sports` | Trail, course, natation, muscu, vélo, autre (liste extensible) | — |
| `seances` | Date, sport, durée, distance, dénivelé, FC moyenne, charge, ressenti, notes, source (COROS ou manuel) | sport, plan prévu, fichier FIT |
| `fichiers_fit` | Fichier brut conservé + données détaillées extraites | séance |
| `series_muscu` | Exercice, séries, répétitions, charge | séance |
| `plans` | Objectif (ex. une course de trail), dates de début et de fin | — |
| `seances_prevues` | Date, sport, structure (échauffement, intervalles, retour au calme), statut (fait, sauté, déplacé), envoyée à COROS ou non | plan, séance réalisée |
| `aliments` | Nom, marque, code-barres, kcal, protéines, glucides, lipides par 100 g, source | — |
| `recettes` | Ingrédients et portions | aliments |
| `repas` | Date, type (déjeuner, dîner, souper, collation, pendant l’effort), quantités | aliments, recettes |
| `objectifs_nutrition` | Cibles de calories et de macros par jour, selon le type de journée (repos, séance facile, sortie longue) | — |
| `mesures_sante` | Poids, VFC, FC repos, sommeil, récupération (venues de COROS) | — |

### Grandes étapes

1. **Fondations** : dépôt GitHub, Supabase, Vercel, connexion, indexation Graphify. Fin : une page vide en ligne sur ton iPhone.
2. **Connexion COROS** : brancher le MCP, vérifier qu’on reçoit bien tes séances et les fichiers FIT, importer l’historique. Fin : tes séances COROS s’affichent dans l’app.
3. **Suivi des entraînements** : journal multisport, saisie manuelle (muscu, natation sans montre), graphiques de volume et de charge.
4. **Nutrition** : recherche d’aliments, scan de code-barres, repas, recettes, macros du jour contre l’objectif.
5. **Plans d’entraînement** : construire un plan, comparer prévu et réalisé, envoyer les séances au calendrier COROS pour qu’elles soient sur la montre.
6. **Plus tard, si utile** : app iPhone native pour Apple Santé, lien entre nutrition et charge d’entraînement, aide de l’IA pour générer des plans.

Chaque étape se termine par une démo que tu valides avant qu’on passe à la suivante.

## 3. Équipe d’agents

Toi tu décides, le coordinateur (moi, dans le chat du projet) gère, et chacun des 7 agents spécialisés travaille dans son propre fil. Un agent ne fusionne jamais de code sans que tu aies vu la démo de l’étape.

*Diagram: Tu décides, le coordinateur gère, sept agents construisent (hiérarchie de l'équipe · patron, coordinateur, 7 agents)*

valide les décisions, fixe les priorités\
confie le travail, revoit, te rend compte\
Toi · le patron · Dernier mot sur tout choix important\
Coordinateur · gestionnaire de projet · Planifie, lance et suit les agents · Te présente les choix à trancher\
Équipe d’agents · un fil chacun, numérotés par ordre de lancement\
1 · Fondations · Repo, base de données · Hébergement, déploiement · Indexation Graphify\
2 · Design UI/UX · Style visuel, maquettes · Parcours d’utilisation · Guidé par tes skills\
3 · Intégration COROS · MCP officiel COROS · Lecture des fichiers FIT · Synchro horaire, historique\
4 · Interface (dév.) · Écrans iPhone et web · Codés selon les maquettes · Graphiques\
5 · Entraînements et plans · Journal multisport · Plans, prévu contre réalisé · Séances envoyées à la montre\
6 · Nutrition · Aliments, code-barres · Repas, recettes · Macros contre objectifs\
7 · Qualité et revue · Tests, revue de code et analyse d’impact sur le travail de tous les agents, avant chaque démo\
Graphify : carte du code partagée par tous les agents

| Ordre | Agent (fil) | Responsabilités | Lancé quand | Remonte au patron |
| --- | --- | --- | --- | --- |
| 0 | Coordinateur | Planifier, découper le travail, lancer et suivre les agents, résumer l’avancement | Déjà actif | Tout choix qui change le but, le coût ou l’ordre des étapes |
| 1 | Fondations | Dépôt GitHub, base de données, hébergement, déploiement automatique, indexation Graphify | Dès ton feu vert | Ce qui demande ton intervention (ex. un compte d’hébergement) |
| 2 | Design UI/UX | Style visuel, maquettes des écrans, parcours d’utilisation, système de design (couleurs, typo, composants), guidé par les skills que tu fournis | Dès ton feu vert, en parallèle de Fondations | Style et maquettes, validés par toi avant qu’on code un écran |
| 3 | Intégration COROS | Connexion au MCP officiel COROS, lecture des fichiers FIT, synchro horaire, import de l’historique | Après Fondations | Connexion de ton compte COROS ; ce qui manque dans les données |
| 4 | Interface (développement) | Code des écrans iPhone et web à partir des maquettes du Design, graphiques | Après les premières maquettes validées | Démo des écrans |
| 5 | Entraînements et plans | Journal multisport, saisie muscu et natation, plans, prévu contre réalisé, envoi des séances à la montre | Après l’agent 3 | Structure d’un plan, méthode de calcul de la charge |
| 6 | Nutrition | Base d’aliments, code-barres, repas, recettes, objectifs de macros | Après l’agent 4 | Sources d’aliments, objectifs par type de journée |
| 7 | Qualité et revue | Tests, revue de code, analyse d’impact avec Graphify avant chaque démo | Dès qu’il y a du code | Bogues bloquants seulement |

Règles de l’équipe :

- **Graphify d’abord** : une fois le premier commit fait, le dépôt est indexé dans Graphify et chaque agent l’utilise pour comprendre le code (définitions, appels, impact, tests) avant de lire les fichiers.
- **Une branche et une PR par fonctionnalité**, revue par l’agent Qualité, puis montrée à toi.
- **Rien d’irréversible sans toi** : comptes payants, suppression de données, connexion de tes comptes.
- Au plus 2 ou 3 agents actifs en même temps, pour garder le contrôle et les coûts.

## 4. Hypothèses et sources

Hypothèses à confirmer :

- Tu es au Québec : unités métriques, interface en français, aliments canadiens prioritaires.
- Budget visé : 0 $ par mois au départ. Le seul coût probable est le compte développeur Apple (99 $ US/an) si on fait l’app native.
- Tes données peuvent vivre dans le nuage (Supabase), protégées par Face ID ou Touch ID (passkey, fonctionne dans Safari sur iPhone et Mac sans app native), avec un code d’accès en secours. Pas de système d’inscription ni de comptes : personne d’autre n’utilise l’app. Seul un compte gratuit chez l’hébergeur est nécessaire.
- Le MCP COROS fournit bien les fichiers FIT et accepte un usage depuis notre propre serveur. C’est le premier test de l’étape 2 ; s’il échoue, on passe au plan B (import FIT).
- L’offre gratuite de Supabase met en pause un projet inactif après environ une semaine (de mémoire, approximatif) ; la synchro horaire le garde actif.

Sources consultées le Dec 21, 2026 :

- [COROS — Build on COROS MCP](https://support.coros.com/hc/en-us/articles/53181619102996)
- [COROS — Connect Your Data](https://support.coros.com/hc/en-us/articles/53181260265492-Connect-Your-Data)
- [COROS — Submit an API Application](https://support.coros.com/hc/en-us/articles/17085887816340-Submit-an-API-Application)
- [COROS — Connecting Apple Health with COROS App](https://support.coros.com/hc/en-us/articles/360041549551-Connecting-Apple-Health-with-COROS-App)
- [COROS — Exporting Workout Data](https://support.coros.com/hc/en-us/articles/360043975752-Exporting-Workout-Data-and-Uploading-to-3rd-Party-Apps)
- [coroslab/COROS-MCP sur GitHub](https://github.com/coroslab/coros-mcp)
- [the5krunner — New COROS MCP (13 mai 2026)](https://the5krunner.com/2026/05/13/coros-mcp-ai-data/)
- [Forum Strava — abonnement requis pour les apps API perso (14 oct. 2026)](https://communityhub.strava.com/developers-api-7/subscription-requirement-for-personal-api-apps-a-step-backwards-for-strava-as-an-activity-hub-14048)
