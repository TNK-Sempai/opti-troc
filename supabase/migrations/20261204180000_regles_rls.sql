-- =============================================================================
-- Lot 1 de l'audit du 3 décembre 2026 : règles d'accès Supabase.
-- Constats SEC-01, SEC-03, S-15, SEC-06, SEC-13 et partie base de SEC-04
-- (audit/RAPPORT.md, audit/06-securite.md, audit/annexe-s15-lectures-annonces.md).
--
-- NE PAS APPLIQUER EN PRODUCTION SANS DÉCISION DE LASS.
-- Retour arrière : supabase/rollback/20261204180000_regles_rls_down.sql.
--
-- Principe : les lectures publiques, la messagerie, le formulaire de contact
-- et l'admin passent par la clé de service (supabaseAdmin), qui ignore RLS.
-- Les rôles anon et authenticated ne gardent que ce que le code utilise
-- réellement avec la session du membre ou depuis le navigateur :
--   - espace vendeur : lecture et écriture de SES annonces ;
--   - recherches : création, modification, suppression des SIENNES ;
--   - messagerie : lecture de SES conversations (temps réel sur messages).
--
-- PRÉREQUIS CODE : app/actions/messages.ts (statut, archivage, suppression
-- des messages de contact) doit être déployé avec supabaseAdmin AVANT cette
-- migration. Avec l'ancienne version (session de l'admin), ces trois actions
-- ne feraient plus rien (0 ligne, sans erreur).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Fonction d'accès : can_access_app(auth.uid())
--    Même règle que canAccessApp (lib/subscription.ts) : admin, ou compte
--    validé avec un abonnement active, trialing ou past_due (délai de grâce).
--    Ne répond que pour l'utilisateur connecté : impossible de sonder un
--    autre membre.
-- -----------------------------------------------------------------------------
create or replace function public.can_access_app(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_user_id is not null
    and p_user_id = auth.uid()
    and exists (
      select 1
      from public.user_profiles p
      where p.id = p_user_id
        and (
          p.role = 'admin'
          or (p.status = 'validated' and p.subscription_status in ('active', 'trialing', 'past_due'))
        )
    );
$$;

revoke execute on function public.can_access_app(uuid) from public, anon, authenticated;
grant execute on function public.can_access_app(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. contact_messages (SEC-01) : plus aucune policy pour anon et authenticated.
--    Formulaire (app/actions/contact.ts) et boîte admin
--    (app/(admin)/admin/messages/page.tsx) passent par la clé de service.
-- -----------------------------------------------------------------------------
drop policy if exists "Authenticated users can read contact messages" on public.contact_messages;
drop policy if exists "Authenticated users can update contact messages" on public.contact_messages;
drop policy if exists "Authenticated users can delete contact messages" on public.contact_messages;
drop policy if exists "Anyone can create contact messages" on public.contact_messages;

-- -----------------------------------------------------------------------------
-- 3. Messagerie (SEC-03)
-- -----------------------------------------------------------------------------

-- 3a. Création et modification de conversations, ajout de participants :
--     routes serveur seulement (app/api/conversations/start, start-wanted,
--     [id]/messages, admin/send-internal-message), avec la clé de service.
drop policy if exists "Users can create conversations" on public.conversations;
drop policy if exists "Users can update their conversations" on public.conversations;
drop policy if exists "System can add participants" on public.conversation_participants;

-- 3b. Participation : chacun ne modifie que SA ligne, et seulement
--     last_read_at et is_archived (droits de colonnes).
drop policy if exists "Users can update their participation" on public.conversation_participants;
create policy "Participants can update their own read state"
  on public.conversation_participants
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke update on public.conversation_participants from anon, authenticated;
grant update (last_read_at, is_archived) on public.conversation_participants to authenticated;

-- 3c. Messages : l'envoi passe par les routes serveur (clé de service, avec
--     limite de débit), et l'édition n'existe pas dans l'application. INSERT
--     et UPDATE sont retirés : plus d'écriture directe par l'API, plus de
--     message déplacé (conversation_id) ni d'expéditeur changé (sender_id).
--     Reste la lecture (SELECT), utilisée par le temps réel de ConversationView.
drop policy if exists "Users can send messages to their conversations" on public.messages;
drop policy if exists "Users can update their own messages" on public.messages;

-- -----------------------------------------------------------------------------
-- 4. Fonctions SECURITY DEFINER (SEC-06)
-- -----------------------------------------------------------------------------

-- 4a. user_in_conversation : utilisée par les policies SELECT de
--     conversations, conversation_participants et messages (et donc par le
--     temps réel de la messagerie). Elle doit rester exécutable par
--     authenticated, mais ne répond plus que pour l'utilisateur connecté.
create or replace function public.user_in_conversation(conv_id uuid, user_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select user_uuid is not null
    and user_uuid = auth.uid()
    and exists (
      select 1
      from public.conversation_participants
      where conversation_id = conv_id
        and user_id = user_uuid
    );
$$;

revoke execute on function public.user_in_conversation(uuid, uuid) from public, anon, authenticated;
grant execute on function public.user_in_conversation(uuid, uuid) to authenticated, service_role;

-- 4b. mark_conversation_read et get_unread_count : réécrites avec auth.uid()
--     (plus de paramètre utilisateur). Aucun appel dans le code aujourd'hui
--     (les non-lus passent par /api/conversations/unread-count).
drop function if exists public.mark_conversation_read(uuid, uuid);
create function public.mark_conversation_read(conv_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.conversation_participants
  set last_read_at = now()
  where conversation_id = conv_id
    and user_id = auth.uid();
$$;

revoke execute on function public.mark_conversation_read(uuid) from public, anon, authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated, service_role;

drop function if exists public.get_unread_count(uuid);
create function public.get_unread_count()
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::integer
  from public.messages m
  join public.conversation_participants cp on m.conversation_id = cp.conversation_id
  where cp.user_id = auth.uid()
    and m.sender_id <> auth.uid()
    and m.created_at > cp.last_read_at;
$$;

revoke execute on function public.get_unread_count() from public, anon, authenticated;
grant execute on function public.get_unread_count() to authenticated, service_role;

-- 4c. Fonctions qui ne doivent pas être appelées depuis le navigateur.
--     Les triggers continuent de fonctionner : le droit EXECUTE n'est pas
--     vérifié au déclenchement.
revoke execute on function public.get_platform_stats() from public, anon, authenticated;
grant execute on function public.get_platform_stats() to service_role;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_listing_insert_rules() from public, anon, authenticated;
revoke execute on function public.enforce_listing_update_rules() from public, anon, authenticated;

-- 4d. search_path fixé sur les 9 fonctions signalées par le conseiller
--     (function_search_path_mutable). user_in_conversation,
--     mark_conversation_read et get_unread_count l'ont déjà (4a, 4b).
alter function public.get_platform_stats() set search_path = public, pg_temp;
alter function public.handle_new_user() set search_path = public, pg_temp;
alter function public.increment_early_adopters() set search_path = public, pg_temp;
alter function public.update_conversation_timestamp() set search_path = public, pg_temp;
alter function public.update_updated_at_column() set search_path = public, pg_temp;
alter function public.update_wanted_items_updated_at() set search_path = public, pg_temp;

-- -----------------------------------------------------------------------------
-- 5. Annonces (S-15, SEC-13, base de SEC-04)
--    Option recommandée de l'annexe S-15 : lecture réservée au propriétaire.
--    Toutes les lectures publiques (/shop, accueil, fiche, alertes,
--    messagerie, admin) passent par la clé de service. Les prix et user_id
--    ne sont plus lisibles avec la clé anonyme ni avec le jeton d'un autre
--    membre.
-- -----------------------------------------------------------------------------

-- 5a. listings : lecture par le propriétaire seulement (user_id n'est plus
--     exposé, SEC-13) ; création et modification réservées aux membres qui
--     ont accès à l'application (SEC-04).
drop policy if exists "Listings are viewable" on public.listings;
create policy "Owners can view their listings"
  on public.listings
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Validated users can create listings" on public.listings;
create policy "Members with access can create listings"
  on public.listings
  for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_access_app(auth.uid()));

drop policy if exists "Users can update own listings" on public.listings;
create policy "Members with access can update their listings"
  on public.listings
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_access_app(auth.uid()));

-- 5b. Détails d'annonce et lots : lecture par le propriétaire seulement.
drop policy if exists "Unit listings are viewable" on public.unit_listings;
create policy "Owners can view their unit listings"
  on public.unit_listings
  for select
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = unit_listings.listing_id and l.user_id = auth.uid()
  ));

drop policy if exists "Lot listings are viewable" on public.lot_listings;
create policy "Owners can view their lot listings"
  on public.lot_listings
  for select
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = lot_listings.listing_id and l.user_id = auth.uid()
  ));

drop policy if exists "Item listings are viewable" on public.item_listings;
create policy "Owners can view their item listings"
  on public.item_listings
  for select
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = item_listings.listing_id and l.user_id = auth.uid()
  ));

drop policy if exists "Lot items are viewable" on public.lot_items;
create policy "Owners can view their lot items"
  on public.lot_items
  for select
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = lot_items.lot_id and l.user_id = auth.uid()
  ));

-- 5c. listing_photos : rôle authenticated seulement (SEC-14), propriétaire.
drop policy if exists "Listing photos are viewable" on public.listing_photos;
create policy "Owners can view their listing photos"
  on public.listing_photos
  for select
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_photos.listing_id and l.user_id = auth.uid()
  ));

drop policy if exists "Users can upload photos" on public.listing_photos;
create policy "Owners can add listing photos"
  on public.listing_photos
  for insert
  to authenticated
  with check (exists (
    select 1 from public.listings l
    where l.id = listing_photos.listing_id and l.user_id = auth.uid()
  ));

drop policy if exists "Users can delete own photos" on public.listing_photos;
create policy "Owners can delete their listing photos"
  on public.listing_photos
  for delete
  to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_photos.listing_id and l.user_id = auth.uid()
  ));

-- -----------------------------------------------------------------------------
-- 6. wanted_items : fusion des policies en double (SEC-14) et accès exigé
--    pour créer ou modifier une recherche (SEC-04). La lecture publique des
--    recherches actives est conservée (page /want-to-buy, budget affiché).
-- -----------------------------------------------------------------------------
drop policy if exists "Users can view own wanted items" on public.wanted_items;
drop policy if exists "Users can view their own wanted items" on public.wanted_items;
drop policy if exists "Users can create own wanted items" on public.wanted_items;
drop policy if exists "Users can create their own wanted items" on public.wanted_items;
drop policy if exists "Users can update own wanted items" on public.wanted_items;
drop policy if exists "Users can update their own wanted items" on public.wanted_items;
drop policy if exists "Users can delete own wanted items" on public.wanted_items;
drop policy if exists "Users can delete their own wanted items" on public.wanted_items;

create policy "Owners can view their wanted items"
  on public.wanted_items
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Members with access can create wanted items"
  on public.wanted_items
  for insert
  to authenticated
  with check (user_id = auth.uid() and public.can_access_app(auth.uid()));

create policy "Members with access can update their wanted items"
  on public.wanted_items
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_access_app(auth.uid()));

create policy "Owners can delete their wanted items"
  on public.wanted_items
  for delete
  to authenticated
  using (user_id = auth.uid());

commit;
