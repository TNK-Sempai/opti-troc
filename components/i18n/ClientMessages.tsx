import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { currentLocale } from '@/i18n/server'
import { BASE_CLIENT_NAMESPACES, type Namespace } from '@/i18n/messages'

/**
 * Fournit aux composants client les espaces de noms dont ils ont besoin
 * (en plus de ceux de l'en-tête, du pied de page et du bandeau), et rien
 * d'autre : les textes des pages restent rendus côté serveur.
 */
export async function ClientMessages({
  namespaces = [],
  children,
}: {
  namespaces?: readonly Namespace[]
  children: React.ReactNode
}) {
  const locale = await currentLocale()
  const all = (await getMessages()) as Record<string, unknown>
  const picked: Record<string, unknown> = {}
  for (const ns of [...BASE_CLIENT_NAMESPACES, ...namespaces]) picked[ns] = all[ns]
  return (
    <NextIntlClientProvider locale={locale} messages={picked}>
      {children}
    </NextIntlClientProvider>
  )
}
