-- Connexion au compte COROS (MCP officiel, OAuth 2.0). Une seule ligne : l'app
-- n'a qu'un utilisateur. Seul le serveur y accède (RLS sans règle).

create table public.connexion_coros (
  id smallint primary key default 1 check (id = 1),
  -- Serveur régional choisi par COROS (ex. https://mcpus.coros.com).
  emetteur text not null,
  client_id text not null,
  jeton_acces text not null,
  -- Change à chaque renouvellement : l'ancien ne marche plus.
  jeton_renouvellement text not null,
  expire_le timestamptz not null,
  connecte_le timestamptz not null default now(),
  -- Verrou : une seule synchro à la fois. Vidé à la fin de la synchro.
  synchro_debut timestamptz,
  derniere_synchro timestamptz,
  derniere_erreur text
);

alter table public.connexion_coros enable row level security;

-- Activités COROS dont le fichier FIT n'a pas pu être importé. COROS limite les
-- téléchargements à 50 par jour : on n'insiste pas après quelques essais.
create table public.echecs_coros (
  activite_id text primary key,
  essais smallint not null default 1,
  message text,
  dernier_essai timestamptz not null default now()
);

alter table public.echecs_coros enable row level security;
