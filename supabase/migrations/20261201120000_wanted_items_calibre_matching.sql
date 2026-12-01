-- Bloc 5 : calibre des recherches et correspondances plus fiables.
-- À appliquer AVANT le déploiement du code du bloc 5 (le code lit et écrit
-- les colonnes size_lens, size_bridge, size_temple de wanted_items).
--
-- État lu en base le 1er décembre 2026 (lecture seule) :
--   - déclencheur unit_listings_notify_wanted_matches : AFTER INSERT OR UPDATE
--     ON unit_listings FOR EACH ROW EXECUTE FUNCTION notify_wanted_item_matches()
--   - index unique wanted_item_notifications (wanted_item_id, listing_id)
--   - notify_wanted_item_matches : SECURITY INVOKER, comparaison ILIKE
--     (référence, ou marque + modèle), budget, recherche active, pas le vendeur.
-- Le déclencheur existant n'est pas recréé : seule la fonction change, avec
-- le même nom et la même signature.
--
-- Droits après cette migration :
--   - la correspondance (match_wanted_items_for_listing) s'exécute avec les
--     droits du propriétaire (security definer) ; personne ne peut l'appeler
--     directement (execute retiré à public, anon et authenticated) ;
--   - les deux fonctions de déclencheur s'exécutent aussi avec les droits du
--     propriétaire, sinon elles ne pourraient plus appeler la correspondance
--     quand un membre publie une annonce (une fonction "returns trigger" ne
--     peut pas être appelée par l'API) ;
--   - plus aucune insertion directe de notification : la règle RLS
--     "System can create notifications" est supprimée. Vérifié avant : aucun
--     code de l'application n'insère dans wanted_item_notifications, et seule
--     la fonction notify_wanted_item_matches y écrit en base.

begin;

-- 1. Calibre facultatif des recherches (valeurs plausibles en millimètres)
alter table public.wanted_items
  add column if not exists size_lens smallint,
  add column if not exists size_bridge smallint,
  add column if not exists size_temple smallint;

alter table public.wanted_items
  add constraint wanted_items_size_lens_range check (size_lens is null or size_lens between 30 and 70),
  add constraint wanted_items_size_bridge_range check (size_bridge is null or size_bridge between 10 and 30),
  add constraint wanted_items_size_temple_range check (size_temple is null or size_temple between 110 and 160);

-- Texte comparable : minuscules, sans espaces, tirets, points ni barres obliques.
-- Renvoie null pour une valeur vide.
create or replace function public.normalize_match_text(value text)
returns text
language sql
immutable
set search_path = public
as $$
  select nullif(regexp_replace(lower(coalesce(value, '')), '[[:space:]./-]+', '', 'g'), '')
$$;

-- Cote d'annonce (texte libre) convertie en nombre entier, sinon null.
create or replace function public.parse_listing_size(value text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case when value ~ '^[[:space:]]*[0-9]{1,3}[[:space:]]*$' then trim(value)::integer end
$$;

-- 2. Correspondances pour une annonce unitaire active.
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
  v_brand text;
  v_model text;
  v_reference text;
  v_lens integer;
  v_bridge integer;
begin
  select status, user_id into v_status, v_seller
  from listings
  where id = p_listing_id;

  -- Seules les annonces actives sont proposées.
  if v_status is distinct from 'active' then
    return;
  end if;

  select brand, model, reference, price, size_lens, size_bridge into v_unit
  from unit_listings
  where listing_id = p_listing_id;

  -- Pas de ligne unit_listings : ce n'est pas une annonce unitaire (lot).
  if not found then
    return;
  end if;

  v_brand := normalize_match_text(v_unit.brand);
  v_model := normalize_match_text(v_unit.model);
  v_reference := normalize_match_text(v_unit.reference);
  v_lens := parse_listing_size(v_unit.size_lens);
  v_bridge := parse_listing_size(v_unit.size_bridge);

  insert into wanted_item_notifications (wanted_item_id, listing_id, user_id)
  select wi.id, p_listing_id, wi.user_id
  from wanted_items wi
  where wi.status = 'active'
    and wi.user_id <> v_seller                                   -- pas le vendeur
    and (
      -- Référence identique (la plus précise)
      (normalize_match_text(wi.reference) is not null
        and normalize_match_text(wi.reference) = v_reference)
      or
      -- Même marque, et modèle de la recherche contenu dans celui de l'annonce
      -- (3 caractères au moins, sinon égalité stricte)
      (normalize_match_text(wi.brand) = v_brand
        and (normalize_match_text(wi.model) is null
             or (length(normalize_match_text(wi.model)) >= 3
                 and strpos(coalesce(v_model, ''), normalize_match_text(wi.model)) > 0)
             or normalize_match_text(wi.model) = v_model))
    )
    -- Calibre : 1 mm d'écart au plus, seulement si les deux côtés sont renseignés.
    and (wi.size_lens is null or v_lens is null or abs(wi.size_lens - v_lens) <= 1)
    and (wi.size_bridge is null or v_bridge is null or abs(wi.size_bridge - v_bridge) <= 1)
    -- Branche ignorée.
    and (wi.max_price is null or v_unit.price <= wi.max_price)  -- budget
  on conflict (wanted_item_id, listing_id) do nothing;
end;
$$;

-- Fonction du déclencheur existant sur unit_listings (après insertion ou
-- modification) : même nom, même signature, nouvelle comparaison.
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

-- 3. Annonce qui (re)passe en 'active' (réactivation par l'admin).
create or replace function public.notify_wanted_matches_on_listing_activation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'active'
     and old.status is distinct from 'active'
     and new.listing_type = 'unit' then
    perform match_wanted_items_for_listing(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists listings_notify_wanted_matches_on_activation on public.listings;
create trigger listings_notify_wanted_matches_on_activation
  after update of status on public.listings
  for each row
  execute function public.notify_wanted_matches_on_listing_activation();

-- 4. Plus d'appel direct à la correspondance, plus d'insertion directe de notification.
revoke execute on function public.match_wanted_items_for_listing(uuid)
  from public, anon, authenticated;
drop policy if exists "System can create notifications"
  on public.wanted_item_notifications;

commit;
