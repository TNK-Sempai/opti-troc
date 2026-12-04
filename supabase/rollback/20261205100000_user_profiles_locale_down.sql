-- Retour arrière de supabase/migrations/20261205100000_user_profiles_locale.sql.
-- NON APPLIQUÉ. Supprime la langue enregistrée des membres.

begin;

alter table public.user_profiles drop constraint if exists user_profiles_locale_check;
alter table public.user_profiles drop column if exists locale;

commit;
