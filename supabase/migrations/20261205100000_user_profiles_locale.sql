-- =============================================================================
-- Traductions, étape 3 : langue du membre, pour les e-mails.
-- NON APPLIQUÉE : à appliquer sur décision de Lass.
-- Retour arrière : supabase/rollback/20261205100000_user_profiles_locale_down.sql.
--
-- Écrite à l'inscription (app/[locale]/(auth)/register/simple-actions.ts) avec
-- la langue du site (fr à la racine, nl sous /nl, en sous /en). Tant que la
-- colonne n'existe pas, l'inscription passe sans elle (repli prévu dans le
-- code). Les comptes existants reçoivent 'fr'.
-- Ajouter 'de', 'es', 'it' à la contrainte quand ces langues arrivent.
-- =============================================================================

begin;

alter table public.user_profiles
  add column if not exists locale text not null default 'fr';

alter table public.user_profiles
  drop constraint if exists user_profiles_locale_check;

alter table public.user_profiles
  add constraint user_profiles_locale_check check (locale in ('fr', 'nl', 'en'));

comment on column public.user_profiles.locale is
  'Langue du membre (fr, nl, en) : langue des e-mails. Écrite à l''inscription, fr par défaut.';

commit;
