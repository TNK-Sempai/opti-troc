-- Bloc 8 : statuts d'annonce (pause, réservée, vendue, brouillon) et verrou
-- des colonnes de listings.
--
-- À relire avant application. Idempotente autant que possible (drop if exists).
--
-- État lu en base avant d'écrire ce fichier (2 décembre 2026) :
--   listings_status_check : active, paused, suspended, banned, archived.
--   SELECT publics en double sur listings, unit_listings, lot_listings et
--   listing_photos (une règle « active ou propriétaire » et une règle
--   « active » seule, qui ne fait rien de plus).
--   Déclencheurs sur listings : update_listings_updated_at (BEFORE UPDATE),
--   listings_notify_wanted_matches_on_activation (AFTER UPDATE OF status),
--   inchangé ici.
--   increment_listing_views : security definer, sans search_path, exécutable
--   par tous.
--
-- Contenu :
--   1. Statuts (reserved, sold, draft) et colonne reserved_at.
--   2. Lecture publique : active, reserved et sold ; règles en double fusionnées.
--   3. Verrou à la mise à jour (enforce_listing_update_rules).
--   4. increment_listing_views recréée à l'identique avec search_path = public,
--      et exécutable seulement par service_role : la fiche l'appelle désormais
--      avec le client admin du serveur, sinon le verrou refuserait la
--      modification de views_count.
--   5. Verrou à la création (enforce_listing_insert_rules) : un vendeur crée
--      une annonce active ou en brouillon, avec des compteurs et des champs de
--      modération vierges. La création actuelle (dashboard/listings/new/
--      actions.ts : user_id, listing_type et status 'active' avec le client de
--      session) passe sans changement.

begin;

-- ---------------------------------------------------------------------------
-- 1. Statuts et date de réservation
-- ---------------------------------------------------------------------------

alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings
  add constraint listings_status_check
  check (status::text = any (array[
    'active', 'paused', 'reserved', 'sold', 'draft',
    'suspended', 'banned', 'archived'
  ]::text[]));

alter table public.listings add column if not exists reserved_at timestamptz;

-- ---------------------------------------------------------------------------
-- 2. Visibilité publique : active, reserved et sold. Le propriétaire voit tout.
--    Les règles en double sont remplacées par une seule règle par table.
-- ---------------------------------------------------------------------------

-- listings
drop policy if exists "Active listings are viewable by everyone" on public.listings;
drop policy if exists "Public can view active listings" on public.listings;
drop policy if exists "Listings are viewable" on public.listings;
create policy "Listings are viewable"
  on public.listings for select
  using (
    status::text in ('active', 'reserved', 'sold')
    or user_id = auth.uid()
  );

-- unit_listings
drop policy if exists "Unit listings are viewable" on public.unit_listings;
drop policy if exists "Public can view active unit listings" on public.unit_listings;
create policy "Unit listings are viewable"
  on public.unit_listings for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = unit_listings.listing_id
        and (l.status::text in ('active', 'reserved', 'sold') or l.user_id = auth.uid())
    )
  );

-- lot_listings
drop policy if exists "Lot listings are viewable" on public.lot_listings;
drop policy if exists "Public can view active lot listings" on public.lot_listings;
create policy "Lot listings are viewable"
  on public.lot_listings for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = lot_listings.listing_id
        and (l.status::text in ('active', 'reserved', 'sold') or l.user_id = auth.uid())
    )
  );

-- listing_photos et lot_items suivent la même règle, sinon une fiche réservée
-- ou vendue lue avec le client de session n'aurait ni photos ni contenu de lot.
drop policy if exists "Listing photos are viewable" on public.listing_photos;
drop policy if exists "Public can view listing photos" on public.listing_photos;
create policy "Listing photos are viewable"
  on public.listing_photos for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_photos.listing_id
        and (l.status::text in ('active', 'reserved', 'sold') or l.user_id = auth.uid())
    )
  );

drop policy if exists "Lot items are viewable" on public.lot_items;
create policy "Lot items are viewable"
  on public.lot_items for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = lot_items.lot_id
        and (l.status::text in ('active', 'reserved', 'sold') or l.user_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Verrou des annonces (BEFORE UPDATE)
--
-- Restreint : requête de l'API avec un jeton anon ou authenticated, d'un
-- utilisateur qui n'est pas admin. Non restreint : service_role (client admin
-- du serveur), admin (user_profiles.role = 'admin'), et une session SQL
-- directe sans jeton (éditeur SQL, migrations).
--
-- Pour tout le monde : sold_at et reserved_at suivent le statut.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_listing_update_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  v_restricted boolean;
  v_seller_statuses constant text[] := array['active', 'paused', 'reserved', 'sold', 'draft'];
begin
  v_restricted := v_jwt_role in ('anon', 'authenticated')
    and not exists (
      select 1 from user_profiles
      where id = auth.uid() and role = 'admin'
    );

  if v_restricted then
    -- Colonnes réservées à l'admin et au serveur.
    if new.user_id is distinct from old.user_id then
      raise exception 'Modification interdite : le propriétaire d''une annonce ne se change pas.' using errcode = '42501';
    end if;
    if new.listing_type is distinct from old.listing_type then
      raise exception 'Modification interdite : le type d''annonce (unité ou lot) ne se change pas.' using errcode = '42501';
    end if;
    if new.views_count is distinct from old.views_count
       or new.contacts_count is distinct from old.contacts_count
       or new.favorites_count is distinct from old.favorites_count then
      raise exception 'Modification interdite : les compteurs d''une annonce sont tenus par la plateforme.' using errcode = '42501';
    end if;
    if new.is_boosted is distinct from old.is_boosted
       or new.boost_expires_at is distinct from old.boost_expires_at
       or new.is_pinned is distinct from old.is_pinned then
      raise exception 'Modification interdite : la mise en avant est réservée à l''administration.' using errcode = '42501';
    end if;
    if new.ban_reason is distinct from old.ban_reason
       or new.suspended_by is distinct from old.suspended_by
       or new.banned_by is distinct from old.banned_by
       or new.suspended_at is distinct from old.suspended_at
       or new.banned_at is distinct from old.banned_at then
      raise exception 'Modification interdite : la modération est réservée à l''administration.' using errcode = '42501';
    end if;

    -- Changement de statut : l'ancien et le nouveau doivent être des statuts
    -- du vendeur. Une annonce suspendue, bannie ou archivée n'en sort pas.
    if new.status is distinct from old.status
       and (not (old.status::text = any (v_seller_statuses))
            or not (new.status::text = any (v_seller_statuses))) then
      raise exception 'Changement de statut interdit : de « % » à « % ».', old.status, new.status using errcode = '42501';
    end if;

    -- Les dates de statut ne se modifient pas à la main.
    new.sold_at := old.sold_at;
    new.reserved_at := old.reserved_at;
  end if;

  -- Dates de statut, pour tout le monde.
  if new.status = 'sold' and old.status is distinct from 'sold' then
    new.sold_at := now();
  elsif new.status is distinct from 'sold' and old.status = 'sold' then
    new.sold_at := null;
  end if;

  if new.status = 'reserved' and old.status is distinct from 'reserved' then
    new.reserved_at := now();
  elsif new.status is distinct from 'reserved' and old.status = 'reserved' then
    new.reserved_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_enforce_update_rules on public.listings;
create trigger listings_enforce_update_rules
  before update on public.listings
  for each row
  execute function public.enforce_listing_update_rules();

-- ---------------------------------------------------------------------------
-- 4. Compteur de vues : même fonction, search_path fixé, service_role seulement
-- ---------------------------------------------------------------------------

create or replace function public.increment_listing_views(listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
BEGIN
  UPDATE listings
  SET views_count = COALESCE(views_count, 0) + 1
  WHERE id = listing_id;
END;
$function$;

revoke execute on function public.increment_listing_views(uuid)
  from public, anon, authenticated;
grant execute on function public.increment_listing_views(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Verrou des annonces à la création (BEFORE INSERT)
--
-- Même définition de « restreint » que pour la mise à jour.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_listing_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jwt_role text := coalesce(auth.jwt() ->> 'role', '');
  v_restricted boolean;
begin
  v_restricted := v_jwt_role in ('anon', 'authenticated')
    and not exists (
      select 1 from user_profiles
      where id = auth.uid() and role = 'admin'
    );

  if v_restricted then
    if new.status is null or new.status::text not in ('active', 'draft') then
      raise exception 'Création interdite : une nouvelle annonce est en ligne ou en brouillon, pas « % ».', new.status using errcode = '42501';
    end if;

    -- Compteurs, mise en avant, modération et dates de statut : valeurs neuves.
    new.views_count := 0;
    new.contacts_count := 0;
    new.favorites_count := 0;
    new.is_boosted := false;
    new.is_pinned := false;
    new.boost_expires_at := null;
    new.ban_reason := null;
    new.suspended_by := null;
    new.banned_by := null;
    new.suspended_at := null;
    new.banned_at := null;
    new.sold_at := null;
    new.reserved_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_enforce_insert_rules on public.listings;
create trigger listings_enforce_insert_rules
  before insert on public.listings
  for each row
  execute function public.enforce_listing_insert_rules();

commit;
