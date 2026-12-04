-- =============================================================================
-- RETOUR ARRIÈRE de supabase/migrations/20261204180000_regles_rls.sql.
-- NON APPLIQUÉ. À lancer à la main (éditeur SQL Supabase) seulement si la
-- migration casse une fonctionnalité.
--
-- Remet exactement l'état relevé en production le 4 décembre 2026
-- (pg_policies et pg_proc, lecture seule) : policies d'origine, fonctions
-- d'origine sans search_path, droits EXECUTE pour anon et authenticated.
-- Attention : rétablit aussi les failles SEC-01, SEC-03, S-15, SEC-06.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 6. wanted_items
-- -----------------------------------------------------------------------------
drop policy if exists "Owners can view their wanted items" on public.wanted_items;
drop policy if exists "Members with access can create wanted items" on public.wanted_items;
drop policy if exists "Members with access can update their wanted items" on public.wanted_items;
drop policy if exists "Owners can delete their wanted items" on public.wanted_items;

create policy "Users can view own wanted items" on public.wanted_items
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can view their own wanted items" on public.wanted_items
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can create own wanted items" on public.wanted_items
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can create their own wanted items" on public.wanted_items
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own wanted items" on public.wanted_items
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can update their own wanted items" on public.wanted_items
  for update to authenticated using (auth.uid() = user_id);
create policy "Users can delete own wanted items" on public.wanted_items
  for delete to authenticated using (auth.uid() = user_id);
create policy "Users can delete their own wanted items" on public.wanted_items
  for delete to authenticated using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5c. listing_photos
-- -----------------------------------------------------------------------------
drop policy if exists "Owners can view their listing photos" on public.listing_photos;
drop policy if exists "Owners can add listing photos" on public.listing_photos;
drop policy if exists "Owners can delete their listing photos" on public.listing_photos;

create policy "Listing photos are viewable" on public.listing_photos
  for select using (exists (
    select 1 from listings l
    where l.id = listing_photos.listing_id
      and (((l.status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (l.user_id = auth.uid()))
  ));
create policy "Users can upload photos" on public.listing_photos
  for insert with check (listing_id in (select listings.id from listings where listings.user_id = auth.uid()));
create policy "Users can delete own photos" on public.listing_photos
  for delete using (listing_id in (select listings.id from listings where listings.user_id = auth.uid()));

-- -----------------------------------------------------------------------------
-- 5b. Détails d'annonce et lots
-- -----------------------------------------------------------------------------
drop policy if exists "Owners can view their unit listings" on public.unit_listings;
create policy "Unit listings are viewable" on public.unit_listings
  for select using (exists (
    select 1 from listings l
    where l.id = unit_listings.listing_id
      and (((l.status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (l.user_id = auth.uid()))
  ));

drop policy if exists "Owners can view their lot listings" on public.lot_listings;
create policy "Lot listings are viewable" on public.lot_listings
  for select using (exists (
    select 1 from listings l
    where l.id = lot_listings.listing_id
      and (((l.status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (l.user_id = auth.uid()))
  ));

drop policy if exists "Owners can view their item listings" on public.item_listings;
create policy "Item listings are viewable" on public.item_listings
  for select using (exists (
    select 1 from listings l
    where l.id = item_listings.listing_id
      and (((l.status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (l.user_id = auth.uid()))
  ));

drop policy if exists "Owners can view their lot items" on public.lot_items;
create policy "Lot items are viewable" on public.lot_items
  for select using (exists (
    select 1 from listings l
    where l.id = lot_items.lot_id
      and (((l.status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (l.user_id = auth.uid()))
  ));

-- -----------------------------------------------------------------------------
-- 5a. listings
-- -----------------------------------------------------------------------------
drop policy if exists "Owners can view their listings" on public.listings;
create policy "Listings are viewable" on public.listings
  for select using ((((status)::text = any (array['active'::text, 'reserved'::text, 'sold'::text])) or (user_id = auth.uid())));

drop policy if exists "Members with access can create listings" on public.listings;
create policy "Validated users can create listings" on public.listings
  for insert with check (
    (auth.uid() = user_id) and (
      (exists (select 1 from user_profiles where user_profiles.id = auth.uid() and (user_profiles.status)::text = 'validated'::text))
      or (exists (select 1 from user_profiles where user_profiles.id = auth.uid() and (user_profiles.role)::text = 'admin'::text))
    )
  );

drop policy if exists "Members with access can update their listings" on public.listings;
create policy "Users can update own listings" on public.listings
  for update using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 4. Fonctions
-- -----------------------------------------------------------------------------
alter function public.get_platform_stats() reset search_path;
alter function public.handle_new_user() reset search_path;
alter function public.increment_early_adopters() reset search_path;
alter function public.update_conversation_timestamp() reset search_path;
alter function public.update_updated_at_column() reset search_path;
alter function public.update_wanted_items_updated_at() reset search_path;

grant execute on function public.get_platform_stats() to public, anon, authenticated, service_role;
grant execute on function public.handle_new_user() to public, anon, authenticated, service_role;
grant execute on function public.enforce_listing_insert_rules() to public, anon, authenticated, service_role;
grant execute on function public.enforce_listing_update_rules() to public, anon, authenticated, service_role;

drop function if exists public.get_unread_count();
create function public.get_unread_count(user_uuid uuid)
returns integer
language sql
security definer
as $$
  SELECT COUNT(*)::INTEGER
  FROM messages m
  JOIN conversation_participants cp ON m.conversation_id = cp.conversation_id
  WHERE cp.user_id = user_uuid
    AND m.sender_id != user_uuid
    AND m.created_at > cp.last_read_at;
$$;
grant execute on function public.get_unread_count(uuid) to public, anon, authenticated, service_role;

drop function if exists public.mark_conversation_read(uuid);
create function public.mark_conversation_read(conv_id uuid, user_uuid uuid)
returns void
language sql
security definer
as $$
  UPDATE conversation_participants
  SET last_read_at = NOW()
  WHERE conversation_id = conv_id AND user_id = user_uuid;
$$;
grant execute on function public.mark_conversation_read(uuid, uuid) to public, anon, authenticated, service_role;

create or replace function public.user_in_conversation(conv_id uuid, user_uuid uuid)
returns boolean
language sql
volatile
security definer
as $$
  SELECT EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_id = conv_id
    AND user_id = user_uuid
  );
$$;
alter function public.user_in_conversation(uuid, uuid) reset search_path;
grant execute on function public.user_in_conversation(uuid, uuid) to public, anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 3. Messagerie
-- -----------------------------------------------------------------------------
create policy "Users can update their own messages" on public.messages
  for update to authenticated using (sender_id = auth.uid());
create policy "Users can send messages to their conversations" on public.messages
  for insert to authenticated
  with check ((sender_id = auth.uid()) and user_in_conversation(conversation_id, auth.uid()));
create policy "Users can update their conversations" on public.conversations
  for update to authenticated using (user_in_conversation(id, auth.uid()));

drop policy if exists "Participants can update their own read state" on public.conversation_participants;
create policy "Users can update their participation" on public.conversation_participants
  for update to authenticated using (user_id = auth.uid());
grant update on public.conversation_participants to anon, authenticated;

create policy "Users can create conversations" on public.conversations
  for insert to authenticated with check (true);
create policy "System can add participants" on public.conversation_participants
  for insert to authenticated with check (true);

-- -----------------------------------------------------------------------------
-- 2. contact_messages
-- -----------------------------------------------------------------------------
create policy "Authenticated users can read contact messages" on public.contact_messages
  for select using (auth.uid() is not null);
create policy "Authenticated users can update contact messages" on public.contact_messages
  for update using (auth.uid() is not null);
create policy "Authenticated users can delete contact messages" on public.contact_messages
  for delete using (auth.uid() is not null);
create policy "Anyone can create contact messages" on public.contact_messages
  for insert with check (true);

-- -----------------------------------------------------------------------------
-- 1. can_access_app (n'existait pas avant la migration)
-- -----------------------------------------------------------------------------
drop function if exists public.can_access_app(uuid);

commit;
