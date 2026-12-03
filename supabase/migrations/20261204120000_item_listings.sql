-- Bloc 13 : produits au-delà des montures (accessoires, entretien, pièces
-- détachées, matériel), envoi possible, recherches par catégorie.
-- À relire puis appliquer à la main, AVANT le déploiement du code du bloc 13.
--
-- État lu en base avant écriture (3 décembre 2026, lecture seule) :
--   listings_listing_type_check : 'unit', 'lot'.
--   Verrous du bloc 8 : enforce_listing_insert_rules (BEFORE INSERT) et
--   enforce_listing_update_rules (BEFORE UPDATE) sur listings ; le type
--   d'annonce ne change pas pour un membre. Ils ne dépendent pas de la valeur
--   du type : ils s'appliquent tels quels à 'item'.
--   Lecture publique (bloc 8) : statut active, reserved ou sold, ou
--   propriétaire. Écriture des tables filles : propriétaire de l'annonce.
--   unit_listings.allow_hand_delivery existe ; lot_listings n'a aucune
--   colonne de remise.
--   wanted_items : brand obligatoire, pas de catégorie.
--   Correspondances (bloc 5, appliqué) : match_wanted_items_for_listing
--   (security definer, execute réservé à postgres et service_role),
--   déclencheur unit_listings_notify_wanted_matches (après insertion ou
--   modification), listings_notify_wanted_matches_on_activation (unités).
--
-- Choix pour « Envoi possible » : une seule colonne listings.allow_shipping,
-- commune aux montures, aux lots et aux produits. La remise en main propre
-- reste dans chaque table de détail (unit_listings existante, item_listings
-- nouvelle, lot_listings ajoutée ici). La règle « au moins une des deux »
-- est contrôlée par les formulaires, pas en base : les annonces existantes
-- n'ont souvent ni l'une ni l'autre.
--
-- Types et états des produits : la liste vit dans lib/product-categories.ts
-- (ajouter un type ou un état = une ligne dans ce fichier). La base contrôle
-- la catégorie (liste fermée) et la forme des valeurs (identifiant court en
-- minuscules) ; le serveur refuse tout type ou état absent du fichier.

begin;

-- ---------------------------------------------------------------------------
-- 1. Type d'annonce 'item'
-- ---------------------------------------------------------------------------
alter table public.listings drop constraint if exists listings_listing_type_check;
alter table public.listings
  add constraint listings_listing_type_check
  check (listing_type::text = any (array['unit', 'lot', 'item']::text[]));

-- ---------------------------------------------------------------------------
-- 2. Envoi possible (toutes les annonces) et remise en main propre des lots
-- ---------------------------------------------------------------------------
alter table public.listings
  add column if not exists allow_shipping boolean not null default false;

alter table public.lot_listings
  add column if not exists allow_hand_delivery boolean not null default false;

-- ---------------------------------------------------------------------------
-- 3. Table item_listings
-- ---------------------------------------------------------------------------
create table if not exists public.item_listings (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  category text not null,
  item_type text not null,
  title text not null,
  brand text,
  model text,
  reference text,
  year smallint,
  condition text not null,
  expiry_date date,
  last_service text,
  compatibility text,
  color text,
  capacity text,
  dimensions text,
  quantity integer not null default 1,
  price numeric(10, 2) not null,
  description text not null default '',
  allow_hand_delivery boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint item_listings_category_check
    check (category in ('accessoire', 'entretien', 'piece', 'materiel')),
  constraint item_listings_item_type_format
    check (item_type ~ '^[a-z0-9_]{1,40}$'),
  constraint item_listings_condition_format
    check (condition ~ '^[a-z0-9_]{1,40}$'),
  constraint item_listings_title_length
    check (char_length(btrim(title)) between 3 and 120),
  constraint item_listings_year_range
    check (year is null or year between 1950 and 2100),
  constraint item_listings_quantity_check
    check (quantity >= 1 and quantity <= 100000),
  constraint item_listings_price_check
    check (price > 0 and price <= 999999.99),
  constraint item_listings_description_length
    check (char_length(description) <= 2000),
  -- Entretien : date de péremption obligatoire.
  constraint item_listings_expiry_required
    check (category <> 'entretien' or expiry_date is not null),
  constraint item_listings_text_lengths
    check (
      coalesce(char_length(brand), 0) <= 100
      and coalesce(char_length(model), 0) <= 120
      and coalesce(char_length(reference), 0) <= 100
      and coalesce(char_length(last_service), 0) <= 120
      and coalesce(char_length(compatibility), 0) <= 200
      and coalesce(char_length(color), 0) <= 60
      and coalesce(char_length(capacity), 0) <= 60
      and coalesce(char_length(dimensions), 0) <= 60
    )
);

create index if not exists item_listings_category_idx on public.item_listings (category, item_type);

drop trigger if exists update_item_listings_updated_at on public.item_listings;
create trigger update_item_listings_updated_at
  before update on public.item_listings
  for each row
  execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 4. RLS de item_listings (modèle du bloc 8)
-- ---------------------------------------------------------------------------
alter table public.item_listings enable row level security;

drop policy if exists "Item listings are viewable" on public.item_listings;
create policy "Item listings are viewable"
  on public.item_listings for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = item_listings.listing_id
        and (l.status::text in ('active', 'reserved', 'sold') or l.user_id = auth.uid())
    )
  );

drop policy if exists "Users can create item listings" on public.item_listings;
create policy "Users can create item listings"
  on public.item_listings for insert
  with check (
    listing_id in (select id from public.listings where user_id = auth.uid() and listing_type = 'item')
  );

drop policy if exists "Users can update own item listings" on public.item_listings;
create policy "Users can update own item listings"
  on public.item_listings for update
  using (listing_id in (select id from public.listings where user_id = auth.uid()))
  with check (listing_id in (select id from public.listings where user_id = auth.uid()));

drop policy if exists "Users can delete own item listings" on public.item_listings;
create policy "Users can delete own item listings"
  on public.item_listings for delete
  using (listing_id in (select id from public.listings where user_id = auth.uid()));

revoke all on public.item_listings from anon;
grant select on public.item_listings to anon;
grant select, insert, update, delete on public.item_listings to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Recherches par catégorie
-- ---------------------------------------------------------------------------
alter table public.wanted_items
  add column if not exists category text not null default 'monture',
  add column if not exists item_type text,
  add column if not exists title text;

-- Une recherche de produit peut ne pas avoir de marque.
alter table public.wanted_items alter column brand drop not null;

alter table public.wanted_items drop constraint if exists wanted_items_category_check;
alter table public.wanted_items
  add constraint wanted_items_category_check
  check (category in ('monture', 'lot', 'accessoire', 'entretien', 'piece', 'materiel'));

alter table public.wanted_items drop constraint if exists wanted_items_item_type_format;
alter table public.wanted_items
  add constraint wanted_items_item_type_format
  check (item_type is null or item_type ~ '^[a-z0-9_]{1,40}$');

alter table public.wanted_items drop constraint if exists wanted_items_title_length;
alter table public.wanted_items
  add constraint wanted_items_title_length
  check (title is null or char_length(btrim(title)) between 3 and 120);

-- Monture et lot : la marque reste obligatoire. Produit : un titre.
alter table public.wanted_items drop constraint if exists wanted_items_category_fields;
alter table public.wanted_items
  add constraint wanted_items_category_fields
  check (
    (category in ('monture', 'lot') and brand is not null)
    or (category not in ('monture', 'lot') and title is not null)
  );

-- ---------------------------------------------------------------------------
-- 6. Correspondances : montures (inchangé, limité aux recherches de montures)
--    et produits (même catégorie, même type si précisé, marque contenue si
--    précisée, budget).
-- ---------------------------------------------------------------------------
create or replace function public.match_wanted_items_for_listing(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status varchar(50);
  v_seller uuid;
  v_unit record;
  v_item record;
  v_brand text;
  v_model text;
  v_reference text;
  v_lens integer;
  v_bridge integer;
  v_item_brand text;
begin
  select status, user_id into v_status, v_seller
  from listings
  where id = p_listing_id;

  -- Seules les annonces actives sont proposées.
  if v_status is distinct from 'active' then
    return;
  end if;

  -- Monture à l'unité : règle du bloc 5, réservée aux recherches de montures.
  select brand, model, reference, price, size_lens, size_bridge into v_unit
  from unit_listings
  where listing_id = p_listing_id;

  if found then
    v_brand := normalize_match_text(v_unit.brand);
    v_model := normalize_match_text(v_unit.model);
    v_reference := normalize_match_text(v_unit.reference);
    v_lens := parse_listing_size(v_unit.size_lens);
    v_bridge := parse_listing_size(v_unit.size_bridge);

    insert into wanted_item_notifications (wanted_item_id, listing_id, user_id)
    select wi.id, p_listing_id, wi.user_id
    from wanted_items wi
    where wi.status = 'active'
      and wi.category = 'monture'
      and wi.user_id <> v_seller
      and (
        (normalize_match_text(wi.reference) is not null
          and normalize_match_text(wi.reference) = v_reference)
        or
        (normalize_match_text(wi.brand) = v_brand
          and (normalize_match_text(wi.model) is null
               or (length(normalize_match_text(wi.model)) >= 3
                   and strpos(coalesce(v_model, ''), normalize_match_text(wi.model)) > 0)
               or normalize_match_text(wi.model) = v_model))
      )
      and (wi.size_lens is null or v_lens is null or abs(wi.size_lens - v_lens) <= 1)
      and (wi.size_bridge is null or v_bridge is null or abs(wi.size_bridge - v_bridge) <= 1)
      and (wi.max_price is null or v_unit.price <= wi.max_price)
    on conflict (wanted_item_id, listing_id) do nothing;
    return;
  end if;

  -- Produit (accessoire, entretien, pièce, matériel).
  select category, item_type, title, brand, price into v_item
  from item_listings
  where listing_id = p_listing_id;

  -- Ni monture ni produit : un lot, sans correspondance automatique.
  if not found then
    return;
  end if;

  -- Marque de l'annonce, sinon son titre (la marque y figure souvent).
  v_item_brand := coalesce(normalize_match_text(v_item.brand), '') || '|' || coalesce(normalize_match_text(v_item.title), '');

  insert into wanted_item_notifications (wanted_item_id, listing_id, user_id)
  select wi.id, p_listing_id, wi.user_id
  from wanted_items wi
  where wi.status = 'active'
    and wi.category = v_item.category
    and wi.user_id <> v_seller
    and (wi.item_type is null or wi.item_type = v_item.item_type)
    and (normalize_match_text(wi.brand) is null
         or strpos(v_item_brand, normalize_match_text(wi.brand)) > 0)
    and (wi.max_price is null or v_item.price <= wi.max_price)
  on conflict (wanted_item_id, listing_id) do nothing;
end;
$$;

-- Fonction de déclencheur inchangée (rappelée ici pour la lisibilité) :
-- elle sert à unit_listings et désormais à item_listings.
create or replace function public.notify_wanted_item_matches()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform match_wanted_items_for_listing(new.listing_id);
  return new;
end;
$$;

drop trigger if exists item_listings_notify_wanted_matches on public.item_listings;
create trigger item_listings_notify_wanted_matches
  after insert or update on public.item_listings
  for each row
  execute function public.notify_wanted_item_matches();

-- Passage en 'active' (publication d'un brouillon, remise en ligne,
-- réactivation) : montures et produits.
create or replace function public.notify_wanted_matches_on_listing_activation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'active'
     and old.status is distinct from 'active'
     and new.listing_type in ('unit', 'item') then
    perform match_wanted_items_for_listing(new.id);
  end if;
  return new;
end;
$$;

-- Mêmes droits qu'au bloc 5 : personne n'appelle la correspondance directement.
revoke execute on function public.match_wanted_items_for_listing(uuid)
  from public, anon, authenticated;
revoke execute on function public.notify_wanted_item_matches()
  from public, anon, authenticated;
revoke execute on function public.notify_wanted_matches_on_listing_activation()
  from public, anon, authenticated;

commit;
