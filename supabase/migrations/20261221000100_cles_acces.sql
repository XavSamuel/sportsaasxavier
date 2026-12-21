-- Clés d'accès (passkeys) pour entrer dans l'app avec Face ID ou Touch ID.
-- Une ligne par appareil activé. Seul le serveur y accède (RLS sans règle).

create table public.cles_acces (
  -- Identifiant de la clé (base64url), fourni par l'appareil.
  id text primary key,
  -- Clé publique COSE, encodée en base64url.
  cle_publique text not null,
  compteur bigint not null default 0,
  transports text[],
  -- Description libre de l'appareil (navigateur), pour s'y retrouver.
  appareil text,
  cree_le timestamptz not null default now(),
  utilisee_le timestamptz
);

alter table public.cles_acces enable row level security;
