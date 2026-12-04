import { defineRouting } from 'next-intl/routing'
import { DEFAULT_LOCALE, LOCALES } from '@/lib/i18n/locales'

/**
 * Langues du site (bloc traductions, étape 3).
 *
 * - Français sans préfixe, à la racine (adresses inchangées) ; /nl et /en
 *   avec préfixe. Adresses non traduites (/nl/shop, pas /nl/aanbod).
 * - localeDetection: false : une adresse sans préfixe est TOUJOURS en
 *   français. Ni le cookie ni Accept-Language ne redirigent depuis la racine
 *   (les robots et les visiteurs voient la version française à la racine).
 * - localeCookie: false : next-intl n'écrit pas de cookie tout seul (sinon
 *   un visiteur francophone au navigateur en anglais recevrait un cookie).
 *   Le cookie NEXT_LOCALE n'est posé que par le sélecteur de langue
 *   (components/layout/LocaleSwitcher.tsx), sur un choix explicite.
 * - alternateLinks: false : les hreflang sont dans le HTML (lib/seo.ts),
 *   pas dans un en-tête HTTP, pour les maîtriser page par page.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
})
