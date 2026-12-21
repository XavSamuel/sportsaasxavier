-- Schéma initial de l'app sportive perso (un seul utilisateur).
--
-- Sécurité : pas de comptes utilisateurs. Le navigateur ne parle jamais
-- directement à Supabase ; seul le serveur Next.js y accède, avec la clé
-- secrète. La sécurité au niveau des lignes (RLS) est donc activée sur toutes
-- les tables SANS aucune règle : la clé publique (anon) ne voit rien.
--
-- Unités : distances en mètres, durées en secondes, masses en grammes ou kg
-- (indiqué dans le nom de la colonne), énergie en kcal.

-- ---------------------------------------------------------------------------
-- Outils
-- ---------------------------------------------------------------------------

create or replace function public.maj_modifie_le()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.source_seance as enum ('coros', 'manuel', 'import_fit');
create type public.statut_seance_prevue as enum ('prevue', 'faite', 'sautee', 'deplacee');
create type public.source_aliment as enum ('open_food_facts', 'fcen', 'usda', 'manuel');
create type public.type_repas as enum ('dejeuner', 'diner', 'souper', 'collation', 'effort');

-- ---------------------------------------------------------------------------
-- Sports
-- ---------------------------------------------------------------------------

create table public.sports (
  id bigint generated always as identity primary key,
  code text not null unique,
  nom text not null,
  ordre smallint not null default 0
);

comment on table public.sports is 'Liste extensible des sports (trail, course, natation, muscu...).';

insert into public.sports (code, nom, ordre) values
  ('trail', 'Trail', 1),
  ('course', 'Course sur route', 2),
  ('natation', 'Natation', 3),
  ('muscu', 'Musculation', 4),
  ('velo', 'Vélo', 5),
  ('randonnee', 'Randonnée', 6),
  ('autre', 'Autre', 99);

-- ---------------------------------------------------------------------------
-- Plans et séances prévues
-- ---------------------------------------------------------------------------

create table public.plans (
  id bigint generated always as identity primary key,
  nom text not null,
  objectif text,
  date_debut date not null,
  date_fin date not null,
  notes text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint plans_dates check (date_fin >= date_debut)
);

comment on table public.plans is 'Plan d''entraînement vers un objectif (ex. une course de trail).';

create table public.seances_prevues (
  id bigint generated always as identity primary key,
  plan_id bigint references public.plans (id) on delete cascade,
  date date not null,
  sport_id bigint not null references public.sports (id),
  titre text not null,
  -- Étapes : échauffement, intervalles, retour au calme... (format libre JSON).
  structure jsonb not null default '[]'::jsonb,
  duree_prevue_s integer check (duree_prevue_s >= 0),
  distance_prevue_m numeric(10, 1) check (distance_prevue_m >= 0),
  statut public.statut_seance_prevue not null default 'prevue',
  envoyee_coros boolean not null default false,
  coros_id text,
  notes text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create index seances_prevues_date_idx on public.seances_prevues (date);
create index seances_prevues_plan_idx on public.seances_prevues (plan_id);

-- ---------------------------------------------------------------------------
-- Séances réalisées
-- ---------------------------------------------------------------------------

create table public.seances (
  id bigint generated always as identity primary key,
  debut timestamptz not null,
  sport_id bigint not null references public.sports (id),
  titre text,
  duree_s integer check (duree_s >= 0),
  distance_m numeric(10, 1) check (distance_m >= 0),
  denivele_positif_m numeric(7, 1) check (denivele_positif_m >= 0),
  denivele_negatif_m numeric(7, 1) check (denivele_negatif_m >= 0),
  fc_moyenne smallint check (fc_moyenne between 20 and 250),
  fc_max smallint check (fc_max between 20 and 250),
  calories_kcal integer check (calories_kcal >= 0),
  charge numeric(7, 1) check (charge >= 0),
  ressenti smallint check (ressenti between 1 and 10),
  notes text,
  source public.source_seance not null default 'manuel',
  -- Identifiant de la séance chez la source (ex. id COROS), pour éviter les doublons.
  source_id text,
  seance_prevue_id bigint unique references public.seances_prevues (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint seances_source_unique unique (source, source_id)
);

create index seances_debut_idx on public.seances (debut desc);
create index seances_sport_idx on public.seances (sport_id);

create table public.fichiers_fit (
  id bigint generated always as identity primary key,
  seance_id bigint not null unique references public.seances (id) on delete cascade,
  -- Chemin du fichier brut dans le bucket privé « fichiers-fit » : AAAA/MM/<sha256>.fit.
  chemin_stockage text not null,
  taille_octets integer check (taille_octets >= 0),
  sha256 text not null unique,
  -- Données détaillées extraites du fichier (tours, séries temporelles...).
  donnees jsonb,
  importe_le timestamptz not null default now()
);

create table public.series_muscu (
  id bigint generated always as identity primary key,
  seance_id bigint not null references public.seances (id) on delete cascade,
  ordre smallint not null default 0,
  exercice text not null,
  repetitions smallint check (repetitions >= 0),
  charge_kg numeric(6, 2) check (charge_kg >= 0),
  duree_s integer check (duree_s >= 0),
  notes text
);

create index series_muscu_seance_idx on public.series_muscu (seance_id, ordre);

-- ---------------------------------------------------------------------------
-- Nutrition
-- ---------------------------------------------------------------------------

create table public.aliments (
  id bigint generated always as identity primary key,
  nom text not null,
  marque text,
  code_barres text unique,
  kcal_100g numeric(6, 1) not null check (kcal_100g >= 0),
  proteines_100g numeric(5, 2) not null default 0 check (proteines_100g >= 0),
  glucides_100g numeric(5, 2) not null default 0 check (glucides_100g >= 0),
  lipides_100g numeric(5, 2) not null default 0 check (lipides_100g >= 0),
  fibres_100g numeric(5, 2) check (fibres_100g >= 0),
  sodium_mg_100g numeric(7, 1) check (sodium_mg_100g >= 0),
  portion_g numeric(7, 1) check (portion_g > 0),
  source public.source_aliment not null default 'manuel',
  source_id text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint aliments_source_unique unique (source, source_id)
);

create index aliments_nom_idx on public.aliments using gin (to_tsvector('french', nom));

create table public.recettes (
  id bigint generated always as identity primary key,
  nom text not null,
  portions numeric(5, 2) not null default 1 check (portions > 0),
  notes text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create table public.recette_ingredients (
  id bigint generated always as identity primary key,
  recette_id bigint not null references public.recettes (id) on delete cascade,
  aliment_id bigint not null references public.aliments (id),
  quantite_g numeric(7, 1) not null check (quantite_g > 0)
);

create index recette_ingredients_recette_idx on public.recette_ingredients (recette_id);

create table public.repas (
  id bigint generated always as identity primary key,
  date date not null,
  type public.type_repas not null,
  notes text,
  cree_le timestamptz not null default now()
);

create index repas_date_idx on public.repas (date);

-- Ce qu'on a mangé à un repas : soit un aliment (en grammes), soit une recette (en portions).
create table public.repas_elements (
  id bigint generated always as identity primary key,
  repas_id bigint not null references public.repas (id) on delete cascade,
  aliment_id bigint references public.aliments (id),
  recette_id bigint references public.recettes (id),
  quantite_g numeric(7, 1) check (quantite_g > 0),
  portions numeric(5, 2) check (portions > 0),
  constraint repas_elements_un_seul check (
    (aliment_id is not null and quantite_g is not null and recette_id is null and portions is null)
    or (recette_id is not null and portions is not null and aliment_id is null and quantite_g is null)
  )
);

create index repas_elements_repas_idx on public.repas_elements (repas_id);

create table public.objectifs_nutrition (
  id bigint generated always as identity primary key,
  -- Type de journée : repos, seance_facile, sortie_longue... (liste libre).
  type_journee text not null unique,
  kcal integer not null check (kcal >= 0),
  proteines_g numeric(6, 1) not null check (proteines_g >= 0),
  glucides_g numeric(6, 1) not null check (glucides_g >= 0),
  lipides_g numeric(6, 1) not null check (lipides_g >= 0),
  modifie_le timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Santé et récupération
-- ---------------------------------------------------------------------------

create table public.mesures_sante (
  id bigint generated always as identity primary key,
  date date not null,
  poids_kg numeric(5, 2) check (poids_kg > 0),
  vfc_ms numeric(5, 1) check (vfc_ms >= 0),
  fc_repos smallint check (fc_repos between 20 and 150),
  sommeil_min smallint check (sommeil_min >= 0),
  score_recuperation smallint check (score_recuperation between 0 and 100),
  source text not null default 'manuel',
  cree_le timestamptz not null default now(),
  constraint mesures_sante_jour_source unique (date, source)
);

-- ---------------------------------------------------------------------------
-- Mise à jour automatique de modifie_le
-- ---------------------------------------------------------------------------

create trigger plans_modifie_le before update on public.plans
  for each row execute function public.maj_modifie_le();
create trigger seances_prevues_modifie_le before update on public.seances_prevues
  for each row execute function public.maj_modifie_le();
create trigger seances_modifie_le before update on public.seances
  for each row execute function public.maj_modifie_le();
create trigger aliments_modifie_le before update on public.aliments
  for each row execute function public.maj_modifie_le();
create trigger recettes_modifie_le before update on public.recettes
  for each row execute function public.maj_modifie_le();
create trigger objectifs_nutrition_modifie_le before update on public.objectifs_nutrition
  for each row execute function public.maj_modifie_le();

-- ---------------------------------------------------------------------------
-- RLS : activée partout, aucune règle (accès serveur seulement)
-- ---------------------------------------------------------------------------

alter table public.sports enable row level security;
alter table public.plans enable row level security;
alter table public.seances_prevues enable row level security;
alter table public.seances enable row level security;
alter table public.fichiers_fit enable row level security;
alter table public.series_muscu enable row level security;
alter table public.aliments enable row level security;
alter table public.recettes enable row level security;
alter table public.recette_ingredients enable row level security;
alter table public.repas enable row level security;
alter table public.repas_elements enable row level security;
alter table public.objectifs_nutrition enable row level security;
alter table public.mesures_sante enable row level security;

-- ---------------------------------------------------------------------------
-- Stockage des fichiers FIT bruts (privé)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('fichiers-fit', 'fichiers-fit', false)
on conflict (id) do nothing;
