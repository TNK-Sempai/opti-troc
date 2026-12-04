'use client'

import { Suspense } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname } from '@/i18n/navigation'
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_NAMES,
  localizePath,
  switcherLocales,
  type AppLocale,
} from '@/lib/i18n/locales'

/**
 * Sélecteur de langue. Deux présentations :
 * - « compact » (en-tête, pied de page) : FR · NL · EN ;
 * - « list » (menu mobile) : un item par langue, nom complet dans sa propre
 *   langue, même style que les autres items du menu (itemClassName).
 *
 * Langues proposées : ENABLED_LOCALES (lib/i18n/locales.ts). Avec une seule
 * langue, le sélecteur n'est affiché nulle part. En local,
 * NEXT_PUBLIC_SHOW_LOCALE_SWITCHER=1 l'affiche avec toutes les langues.
 *
 * Chaque lien garde la page et ses paramètres, porte hreflang, lang et un
 * nom accessible qui contient le texte visible (« NL, Nederlands » en
 * compact, « Nederlands » en liste) ; la langue active a aria-current="true".
 * Adresses directes : /shop (français, sans préfixe), /nl/shop, /en/shop.
 * Lien HTML simple (rechargement complet) : le layout racine, qui porte
 * <html lang>, est ainsi rendu dans la nouvelle langue. Le clic pose le
 * cookie NEXT_LOCALE (choix explicite, seul endroit où il est écrit).
 */
function rememberLocale(locale: AppLocale) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${LOCALE_COOKIE}=${locale}; Max-Age=${LOCALE_COOKIE_MAX_AGE}; path=/; SameSite=Lax${secure}`
}

type Variant = 'compact' | 'list'

interface LinksProps {
  withQuery: boolean
  variant: Variant
  itemClassName?: (active: boolean) => string
}

function Links({ withQuery, variant, itemClassName }: LinksProps) {
  const locale = useLocale() as AppLocale
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = withQuery ? searchParams.toString() : ''
  const href = query ? `${pathname}?${query}` : pathname

  return (
    <ul className={variant === 'list' ? 'space-y-1' : undefined}>
      {switcherLocales().map((l) => {
        const active = l === locale
        return (
          <li key={l}>
            <a
              href={localizePath(href, l)}
              hrefLang={l}
              lang={l}
              aria-label={variant === 'list' ? LOCALE_NAMES[l] : `${l.toUpperCase()}, ${LOCALE_NAMES[l]}`}
              aria-current={active ? 'true' : undefined}
              className={variant === 'list' ? itemClassName?.(active) : undefined}
              onClick={() => rememberLocale(l)}
            >
              {variant === 'list' ? LOCALE_NAMES[l] : l.toUpperCase()}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

export function LocaleSwitcher({
  className = '',
  variant = 'compact',
  itemClassName,
}: {
  className?: string
  variant?: Variant
  /** Classe d'un item selon qu'il est actif (présentation « list »). */
  itemClassName?: (active: boolean) => string
}) {
  const t = useTranslations('locale')
  if (switcherLocales().length < 2) return null
  return (
    <nav className={`${variant === 'compact' ? 'ot-lang' : ''} ${className}`.trim()} aria-label={t('switcherLabel')}>
      {/* Sans paramètres d'adresse tant que la page n'a pas fini de les lire. */}
      <Suspense fallback={<Links withQuery={false} variant={variant} itemClassName={itemClassName} />}>
        <Links withQuery variant={variant} itemClassName={itemClassName} />
      </Suspense>
    </nav>
  )
}
