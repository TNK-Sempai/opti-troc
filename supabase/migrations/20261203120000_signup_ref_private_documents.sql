-- Bloc 12 : source d'inscription (?ref=) et justificatifs privés.
-- À relire puis appliquer à la main. Ne modifie aucune donnée existante.
--
-- État lu avant écriture (lecture seule) :
--   user_profiles : RLS active, SELECT seulement pour authenticated (aucun
--   droit INSERT ni UPDATE pour anon et authenticated). Toutes les écritures
--   passent par la clé de service (inscription, onboarding, admin).
--   user_documents : document_url text NOT NULL, lecture de ses propres lignes.

begin;

-- ---------------------------------------------------------------------------
-- 1. user_profiles.signup_ref : source d'arrivée, liste fermée
-- ---------------------------------------------------------------------------
alter table public.user_profiles
  add column if not exists signup_ref text;

-- Même liste que lib/signup-ref.ts (SIGNUP_REFS). Nouvelle source : nouvelle
-- migration qui remplace cette contrainte.
alter table public.user_profiles
  drop constraint if exists user_profiles_signup_ref_check;
alter table public.user_profiles
  add constraint user_profiles_signup_ref_check
  check (signup_ref is null or signup_ref in ('beoptic'));

comment on column public.user_profiles.signup_ref is
  'Source d''inscription (?ref=), écrite une seule fois à l''inscription. Liste fermée : lib/signup-ref.ts.';

-- Verrou : une fois renseignée, la source ne change plus, quel que soit le
-- rôle (un membre n'a de toute façon aucun droit d'écriture sur la table).
-- Seul un propriétaire de la base peut corriger, en désactivant le
-- déclencheur le temps de la correction.
create or replace function public.lock_signup_ref()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.signup_ref is not null and new.signup_ref is distinct from old.signup_ref then
    raise exception 'signup_ref ne peut plus être modifiée'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_signup_ref on public.user_profiles;
create trigger lock_signup_ref
  before update of signup_ref on public.user_profiles
  for each row
  execute function public.lock_signup_ref();

-- Défense en profondeur : aucun droit d'écriture côté client sur cette
-- colonne, même si des droits de table étaient rouverts un jour.
revoke insert (signup_ref), update (signup_ref) on public.user_profiles from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. user_documents : référence Cloudinary privée au lieu d'une URL publique
-- ---------------------------------------------------------------------------
alter table public.user_documents
  add column if not exists cloudinary_public_id text,
  add column if not exists cloudinary_resource_type text,
  add column if not exists cloudinary_delivery_type text,
  add column if not exists cloudinary_format text;

-- Les nouveaux justificatifs n'ont plus d'URL publique.
alter table public.user_documents
  alter column document_url drop not null;

alter table public.user_documents
  drop constraint if exists user_documents_location_check;
alter table public.user_documents
  add constraint user_documents_location_check
  check (document_url is not null or cloudinary_public_id is not null);

alter table public.user_documents
  drop constraint if exists user_documents_cloudinary_types_check;
alter table public.user_documents
  add constraint user_documents_cloudinary_types_check
  check (
    (cloudinary_resource_type is null or cloudinary_resource_type in ('image', 'raw', 'video'))
    and (cloudinary_delivery_type is null or cloudinary_delivery_type in ('upload', 'authenticated', 'private'))
  );

comment on column public.user_documents.cloudinary_public_id is
  'Justificatif Cloudinary (type authenticated). Lecture admin seulement, par URL signée de 10 minutes.';

commit;
