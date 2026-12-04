/**
 * Pays et numéros d'entreprise du dossier, encore lus en français par le
 * formulaire du profil (/dashboard/profil, étape 4 session 2). Les pages
 * d'accès lisent les mêmes textes dans messages/<langue>.json (auth).
 */
type CountryCode = 'FR' | 'BE' | 'NL' | 'LU'

export const onboardingCountries: { value: CountryCode; label: string }[] = [
  { value: 'FR', label: 'France' },
  { value: 'BE', label: 'Belgique' },
  { value: 'NL', label: 'Pays-Bas' },
  { value: 'LU', label: 'Luxembourg' },
]

/** Libellés et exemples selon le pays (texte seulement, la validation ne change pas). */
export const companyIdByCountry: Record<
  CountryCode,
  { label: string; placeholder: string; vatPlaceholder: string; document: string }
> = {
  FR: { label: 'SIREN', placeholder: '123 456 789', vatPlaceholder: 'FR12123456789', document: 'un extrait Kbis de moins de 3 mois' },
  BE: { label: 'N° BCE', placeholder: '0123.456.789', vatPlaceholder: 'BE0123456789', document: 'un extrait de la BCE' },
  NL: { label: 'N° KVK', placeholder: '12345678', vatPlaceholder: 'NL123456789B01', document: 'un extrait du KVK' },
  LU: { label: 'N° RCS', placeholder: 'B123456', vatPlaceholder: 'LU12345678', document: 'un extrait du RCS' },
}
