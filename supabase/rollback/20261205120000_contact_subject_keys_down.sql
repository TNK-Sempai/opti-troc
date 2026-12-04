-- Retour arrière de supabase/migrations/20261205120000_contact_subject_keys.sql.
-- NON APPLIQUÉ. Remet les libellés français, et le texte d'origine des sujets
-- convertis en « other » (subject_legacy).

begin;

alter table public.contact_messages drop constraint if exists contact_messages_subject_check;

update public.contact_messages
set subject = coalesce(subject_legacy, case subject
  when 'signup' then 'Inscription'
  when 'subscription' then 'Abonnement'
  when 'listing' then 'Une annonce'
  when 'other' then 'Autre'
  else subject
end);

alter table public.contact_messages drop column if exists subject_legacy;

commit;
