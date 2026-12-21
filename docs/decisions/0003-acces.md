# 0003 — Accès : code d’accès, Face ID / Touch ID en option

- **Date** : 2026-12-21
- **Statut** : acceptée

## Contexte

Un seul utilisateur : pas de système d’inscription ni de comptes. Sans
protection, quiconque trouve l’adresse de l’app pourrait voir et modifier les
données et les plans.

## Décision

- Toute l’app est protégée par un code d’accès (`APP_ACCESS_CODE`).
- Une fois entré, on peut activer Face ID / Touch ID sur l’appareil : c’est une
  clé d’accès (passkey, WebAuthn). Les connexions suivantes se font sans code.
- La session dure 180 jours (cookie signé).
- Le navigateur ne parle jamais directement à Supabase : tout passe par le
  serveur, et la RLS est activée sans règle sur toutes les tables.

## Conséquences

- Une clé d’accès est liée à l’adresse de l’app : celle créée sur l’adresse de
  production ne marche pas sur une adresse d’aperçu Vercel (le code, oui).
- Changer `SESSION_SECRET` déconnecte tous les appareils.
