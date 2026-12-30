-- Bibliothèque : les séances que Xavier garde pour les reprendre un autre jour.
-- Même contenu que seances_prevues, sans date ni statut.

create table public.seances_modeles (
  id bigint generated always as identity primary key,
  sport_id bigint not null references public.sports (id),
  titre text not null,
  -- Dénivelé et programme (exercices ou intervalles), comme dans seances_prevues.
  structure jsonb not null default '[]'::jsonb,
  duree_prevue_s integer check (duree_prevue_s >= 0),
  distance_prevue_m numeric(10, 1) check (distance_prevue_m >= 0),
  notes text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create trigger seances_modeles_modifie_le before update on public.seances_modeles
  for each row execute function public.maj_modifie_le();

alter table public.seances_modeles enable row level security;

-- Le serveur de l'app, et lui seul, lit et écrit cette table.
grant all on table public.seances_modeles to service_role;

-- Rend la table visible tout de suite pour l'app.
notify pgrst, 'reload schema';
