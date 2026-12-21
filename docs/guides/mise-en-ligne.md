# Mise en ligne (à faire une fois)

Tout est gratuit. Compte environ 20 minutes. Les clés et le code d’accès ne
vont **jamais** dans le code ni dans une conversation : seulement dans Vercel
et dans ton fichier `.env.local` (ignoré par Git).

## 1. Créer la base Supabase

1. Va sur [supabase.com](https://supabase.com) et crée un compte (connexion
   avec GitHub possible).
2. **New project** : nom `sport`, un mot de passe de base de données (garde-le
   dans ton gestionnaire de mots de passe), région **Canada (Central)**,
   offre **Free**.
3. Une fois le projet prêt, ouvre **SQL Editor**. Pour chaque fichier de
   [`supabase/migrations/`](../../supabase/migrations), **dans l’ordre des
   noms**, colle tout son contenu et clique **Run**. Chaque fois, le message
   doit être « Success ».
4. Dans **Project Settings > API Keys**, note :
   - l’**URL du projet** (`https://xxxx.supabase.co`) → `SUPABASE_URL` ;
   - la **clé secrète** (`sb_secret_…`, ou `service_role` dans l’ancien
     affichage) → `SUPABASE_SECRET_KEY`. Ne la partage jamais.

> L’offre gratuite met en pause un projet resté inactif environ une semaine.
> La synchro COROS horaire (étape suivante) le gardera actif. En cas de
> pause, un clic sur **Restore** dans Supabase le relance.

## 2. Choisir le code d’accès et le secret de session

- `APP_ACCESS_CODE` : le code que tu taperas pour entrer. Prends quelque
  chose de long et facile à retenir (une phrase de 4 ou 5 mots, par exemple).
- `SESSION_SECRET` : une longue chaîne aléatoire qui signe tes sessions. Pour
  en générer une, dans le Terminal du Mac : `openssl rand -hex 32`.

## 3. Déployer sur Vercel

1. Va sur [vercel.com](https://vercel.com) et crée un compte **Hobby** avec
   ton compte GitHub.
2. **Add New > Project**, importe le dépôt `sportsaasxavier`. Vercel détecte
   Next.js tout seul.
3. Avant de cliquer **Deploy**, ouvre **Environment Variables** et ajoute les
   quatre variables : `APP_ACCESS_CODE`, `SESSION_SECRET`, `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY`.
4. **Deploy**. Vercel te donne une adresse du genre
   `https://sportsaasxavier.vercel.app`.
5. Vérifie : ouvre l’adresse, entre ton code, puis ouvre
   `https://<ton-adresse>/api/etat`. Tu dois voir `"base":"ok"` et
   `"sports":7`.

Ensuite, chaque fusion sur `main` redéploie l’app automatiquement, et chaque
PR reçoit sa propre adresse d’aperçu (protégée par le même code).

## 4. Installer l’app sur l’iPhone

1. Ouvre l’adresse Vercel dans **Safari**.
2. Touche **Partager**, puis **Sur l’écran d’accueil**, puis **Ajouter**.
3. Ouvre l’app depuis l’écran d’accueil et entre ton code.
4. Sur l’accueil, touche **Activer Face ID / Touch ID** et confirme.
   Les fois suivantes, touche **Entrer avec Face ID / Touch ID**.

Fais l’étape 4 aussi sur ton ordinateur (Touch ID sur Mac) si tu veux.
Le code reste toujours utilisable en secours.
