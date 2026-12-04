-- =============================================================================
-- Traductions, étape 3 : sujet du formulaire de contact enregistré sous forme
-- d'identifiant (signup, subscription, listing, other) au lieu du libellé
-- français. L'admin et l'e-mail à l'équipe affichent le libellé
-- (lib/copy/contact.ts, contactSubjectLabel).
-- NON APPLIQUÉE : à appliquer sur décision de Lass.
-- Retour arrière : supabase/rollback/20261205120000_contact_subject_keys_down.sql.
--
-- Le code envoie déjà les identifiants et affiche aussi les anciennes valeurs :
-- il fonctionne avant comme après cette migration.
--
-- Conversion des lignes existantes (relevé du 4 décembre 2026 : « Autre » x2,
-- « test » x1) :
--   Inscription -> signup, Abonnement -> subscription, Une annonce -> listing,
--   Autre -> other ; toute autre valeur -> other, avec le texte d'origine
--   conservé dans subject_legacy (rien n'est perdu).
-- =============================================================================

begin;

alter table public.contact_messages
  add column if not exists subject_legacy text;

comment on column public.contact_messages.subject_legacy is
  'Sujet d''origine quand il ne correspondait à aucun identifiant (avant le passage en identifiants).';

update public.contact_messages
set subject_legacy = subject
where subject not in ('Inscription', 'Abonnement', 'Une annonce', 'Autre',
                      'signup', 'subscription', 'listing', 'other');

update public.contact_messages
set subject = case subject
  when 'Inscription' then 'signup'
  when 'Abonnement' then 'subscription'
  when 'Une annonce' then 'listing'
  when 'Autre' then 'other'
  when 'signup' then 'signup'
  when 'subscription' then 'subscription'
  when 'listing' then 'listing'
  when 'other' then 'other'
  else 'other'
end;

alter table public.contact_messages
  drop constraint if exists contact_messages_subject_check;

alter table public.contact_messages
  add constraint contact_messages_subject_check
  check (subject in ('signup', 'subscription', 'listing', 'other'));

commit;
